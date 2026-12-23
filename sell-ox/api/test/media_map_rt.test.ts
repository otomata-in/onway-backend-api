import type { MapViewportResult, PrismaClient } from '@sellox/db';
import type { ListingService } from '@sellox/domain';
import {
  RT_CLIENT_EVENTS,
  RT_SERVER_EVENTS,
  rtConversationRoom,
  rtUserRoom,
} from '@sellox/contracts';
import type { FastifyInstance } from 'fastify';
import type { Socket } from 'socket.io';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  signAccessToken,
} from '../src/app.js';
import mapRoutes from '../src/modules/map/routes.js';
import {
  createRoutingClient,
  haversineDistanceMeters,
} from '../src/modules/map/routingClient.js';
import {
  MAP_TILE_CACHE_TTL_SEC,
  parseAttributeFilters,
} from '../src/modules/map/service.js';
import mediaRoutes from '../src/modules/media/routes.js';
import { PRESIGN_PUT_TTL_SEC } from '../src/modules/media/service.js';
import {
  PRESENCE_TTL_SEC,
  createRtAuthMiddleware,
  handleAuthRefresh,
  presenceRedisKey,
} from '../src/realtime/auth-handshake.js';
import {
  type RtEmitTarget,
  createBroadcaster,
} from '../src/realtime/broadcaster.js';
import {
  type ConversationAccessChecker,
  registerRtRoomHandlers,
} from '../src/realtime/room-handlers.js';

const TEST_JWT_SECRET = 'test-jwt-access-secret-minimum-32-chars-active!';
const OWNER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
const LISTING_ID = '33333333-3333-4333-8333-333333333333';
const MEDIA_ID_1 = '44444444-4444-4444-8444-444444444444';
const MEDIA_ID_2 = '55555555-5555-4555-8555-555555555555';
const CONV_ID = '66666666-6666-4666-8666-666666666666';
const MSG_ID = '77777777-7777-4777-8777-777777777777';
const OFFER_ID = '88888888-8888-4888-8888-888888888888';
const VISIT_ID = '99999999-9999-4999-8999-999999999999';
const NOTIF_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ACTION_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

async function makeToken(
  userId: string,
  expiresInSec = 900,
): Promise<string> {
  return signAccessToken(
    {
      userId,
      role: 'USER',
      sessionId: 'sess-1',
    },
    { secret: TEST_JWT_SECRET, expiresInSec },
  );
}

// ============================================================================
// P1-API-01 — Media Routes
// ============================================================================

describe('P1-API-01 media routes', () => {
  interface FakeMediaRow {
    id: string;
    listingId: string;
    type: 'IMAGE' | 'VIDEO';
    status: 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED' | 'REJECTED';
    sortOrder: number;
    objectKeyRaw: string;
    mimeType: string;
    sizeBytes: number;
    width: number | null;
    height: number | null;
    durationS: number | null;
    blurhash: string | null;
    takenInApp: boolean;
    capturedAt: Date | null;
    urlThumb: string | null;
    urlCard: string | null;
    urlFull: string | null;
  }

  let app: FastifyInstance;
  let redis: ReturnType<typeof createInMemoryRedis>;
  let s3: ReturnType<typeof createInMemoryS3Service>;
  let queues: ReturnType<typeof createInMemoryQueueRegistry>;
  let mediaRows: FakeMediaRow[];
  let listingSellerId: string;
  let listingStatus: 'DRAFT' | 'ACTIVE';
  let ownerToken: string;
  let otherToken: string;

  beforeEach(async () => {
    redis = createInMemoryRedis();
    s3 = createInMemoryS3Service();
    queues = createInMemoryQueueRegistry();
    mediaRows = [];
    listingSellerId = OWNER_ID;
    listingStatus = 'ACTIVE';
    ownerToken = await makeToken(OWNER_ID);
    otherToken = await makeToken(OTHER_USER_ID);

    const fakePrisma = {
      listing: {
        findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
          if (where.id !== LISTING_ID) return null;
          return { id: LISTING_ID, sellerId: listingSellerId, deletedAt: null };
        }),
      },
      listingMedia: {
        count: vi.fn(
          async ({
            where,
          }: {
            where: {
              listingId: string;
              type?: string;
              status?: { in?: string[] };
            };
          }) => {
            return mediaRows.filter((row) => {
              if (row.listingId !== where.listingId) return false;
              if (where.type && row.type !== where.type) return false;
              if (where.status?.in && !where.status.in.includes(row.status)) {
                return false;
              }
              return true;
            }).length;
          },
        ),
        create: vi.fn(async ({ data }: { data: Omit<FakeMediaRow, 'width' | 'height' | 'durationS' | 'blurhash' | 'urlThumb' | 'urlCard' | 'urlFull'> }) => {
          const created: FakeMediaRow = {
            ...data,
            width: null,
            height: null,
            durationS: null,
            blurhash: null,
            urlThumb: null,
            urlCard: null,
            urlFull: null,
          };
          mediaRows.push(created);
          return created;
        }),
        findUnique: vi.fn(
          async ({
            where,
            include,
          }: {
            where: { id: string };
            include?: { listing?: unknown };
          }) => {
            const found = mediaRows.find((r) => r.id === where.id);
            if (!found) return null;
            if (include?.listing) {
              return {
                ...found,
                listing: { id: found.listingId, sellerId: listingSellerId },
              };
            }
            return found;
          },
        ),
        findMany: vi.fn(async ({ where }: { where: { listingId: string } }) => {
          return mediaRows
            .filter((r) => r.listingId === where.listingId)
            .sort((a, b) => a.sortOrder - b.sortOrder);
        }),
        update: vi.fn(
          async ({
            where,
            data,
          }: {
            where: { id: string };
            data: Partial<FakeMediaRow>;
          }) => {
            const row = mediaRows.find((r) => r.id === where.id);
            if (!row) throw new Error('Not found');
            Object.assign(row, data);
            return row;
          },
        ),
      },
      $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    } as unknown as PrismaClient;

    const fakeListingService = {
      deleteListingMedia: vi.fn(
        async (
          input: { listingId: string; mediaId: string },
          ctx: { actorId?: string },
        ) => {
          if (ctx.actorId !== listingSellerId) {
            throw Object.assign(new Error('Forbidden'), { code: 'FORBIDDEN' });
          }
          const target = mediaRows.find(
            (r) => r.id === input.mediaId && r.listingId === input.listingId,
          );
          if (!target) {
            throw Object.assign(new Error('Not found'), { code: 'NOT_FOUND' });
          }
          const readyCount = mediaRows.filter(
            (r) =>
              r.listingId === input.listingId &&
              r.type === 'IMAGE' &&
              r.status === 'READY',
          ).length;
          if (
            listingStatus === 'ACTIVE' &&
            target.type === 'IMAGE' &&
            target.status === 'READY' &&
            readyCount <= 1
          ) {
            throw Object.assign(
              new Error('Cannot delete the last READY photo on a live listing'),
              { code: 'INVALID_STATE_TRANSITION' },
            );
          }
          mediaRows = mediaRows.filter((r) => r.id !== input.mediaId);
          return {
            deleted: true as const,
            remainingReadyImages:
              target.status === 'READY'
                ? Math.max(0, readyCount - 1)
                : readyCount,
          };
        },
      ),
    } as unknown as ListingService;

    app = await buildApp({
      prisma: fakePrisma,
      redis,
      s3,
      queues,
      env: { ...process.env, JWT_ACCESS_SECRET: TEST_JWT_SECRET },
      disableDefaultRoutes: true,
      logger: false,
    });
    let idSeq = 0;
    await app.register(mediaRoutes, {
      listingService: fakeListingService,
      generateMediaId: () => {
        idSeq += 1;
        return `00000000-0000-4000-8000-${String(idSeq).padStart(12, '0')}`;
      },
    });
    await app.ready();
  });

  it('issues 10m presigned PUT URL for raw/{userId}/{mediaId}.jpg and supports Idempotency-Key replay', async () => {
    const first = await app.inject({
      method: 'POST',
      url: '/v1/media/upload-url',
      headers: {
        authorization: `Bearer ${ownerToken}`,
        'idempotency-key': 'media-key-1',
      },
      payload: {
        purpose: 'LISTING',
        listingId: LISTING_ID,
        type: 'IMAGE',
        mimeType: 'image/jpeg',
        sizeBytes: 250_000,
      },
    });

    expect(first.statusCode).toBe(201);
    const body1 = first.json();
    expect(body1.data.method).toBe('PUT');
    expect(body1.data.objectKey).toBe(
      `raw/${OWNER_ID}/${body1.data.mediaId}.jpg`,
    );
    expect(body1.data.uploadUrl).toContain(`X-Amz-Expires=${PRESIGN_PUT_TTL_SEC}`);
    expect(mediaRows).toHaveLength(1);

    const replay = await app.inject({
      method: 'POST',
      url: '/v1/media/upload-url',
      headers: {
        authorization: `Bearer ${ownerToken}`,
        'idempotency-key': 'media-key-1',
      },
      payload: {
        purpose: 'LISTING',
        listingId: LISTING_ID,
        type: 'IMAGE',
        mimeType: 'image/jpeg',
        sizeBytes: 250_000,
      },
    });

    expect(replay.statusCode).toBe(201);
    expect(replay.headers['x-idempotency-replayed']).toBe('true');
    expect(replay.json().data.mediaId).toBe(body1.data.mediaId);
    expect(mediaRows).toHaveLength(1);
  });

  it('rejects SVG with 415, non-image with 415, and >15 MB image with 413', async () => {
    const svgRes = await app.inject({
      method: 'POST',
      url: '/v1/media/upload-url',
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        purpose: 'LISTING',
        listingId: LISTING_ID,
        type: 'IMAGE',
        mimeType: 'image/svg+xml',
        sizeBytes: 1024,
      },
    });
    expect(svgRes.statusCode).toBe(415);
    expect(svgRes.json().error.code).toBe('UNSUPPORTED_MEDIA_TYPE');

    const pdfRes = await app.inject({
      method: 'POST',
      url: '/v1/media/upload-url',
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        purpose: 'LISTING',
        listingId: LISTING_ID,
        type: 'IMAGE',
        mimeType: 'application/pdf',
        sizeBytes: 1024,
      },
    });
    expect(pdfRes.statusCode).toBe(415);

    const tooBigRes = await app.inject({
      method: 'POST',
      url: '/v1/media/upload-url',
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        purpose: 'LISTING',
        listingId: LISTING_ID,
        type: 'IMAGE',
        mimeType: 'image/jpeg',
        sizeBytes: 15 * 1024 * 1024 + 1,
      },
    });
    expect(tooBigRes.statusCode).toBe(413);
    expect(tooBigRes.json().error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('rejects >15 images on a listing with 400 and non-owner with 403', async () => {
    for (let i = 0; i < 15; i += 1) {
      mediaRows.push({
        id: `00000000-0000-4000-8000-0000000001${String(i).padStart(2, '0')}`,
        listingId: LISTING_ID,
        type: 'IMAGE',
        status: 'READY',
        sortOrder: i,
        objectKeyRaw: `raw/${OWNER_ID}/img-${i}.jpg`,
        mimeType: 'image/jpeg',
        sizeBytes: 1000,
        width: 800,
        height: 600,
        durationS: null,
        blurhash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4',
        takenInApp: false,
        capturedAt: null,
        urlThumb: null,
        urlCard: null,
        urlFull: null,
      });
    }

    const overLimit = await app.inject({
      method: 'POST',
      url: '/v1/media/upload-url',
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        purpose: 'LISTING',
        listingId: LISTING_ID,
        type: 'IMAGE',
        mimeType: 'image/jpeg',
        sizeBytes: 1000,
      },
    });
    expect(overLimit.statusCode).toBe(400);
    expect(overLimit.json().error.code).toBe('VALIDATION_ERROR');

    const forbidden = await app.inject({
      method: 'POST',
      url: '/v1/media/upload-url',
      headers: { authorization: `Bearer ${otherToken}` },
      payload: {
        purpose: 'LISTING',
        listingId: LISTING_ID,
        type: 'IMAGE',
        mimeType: 'image/jpeg',
        sizeBytes: 1000,
      },
    });
    expect(forbidden.statusCode).toBe(403);
  });

  it('completes upload after HeadObject check and enqueues media.process', async () => {
    const objectKey = `raw/${OWNER_ID}/${MEDIA_ID_1}.jpg`;
    mediaRows.push({
      id: MEDIA_ID_1,
      listingId: LISTING_ID,
      type: 'IMAGE',
      status: 'UPLOADING',
      sortOrder: 0,
      objectKeyRaw: objectKey,
      mimeType: 'image/jpeg',
      sizeBytes: 4096,
      width: null,
      height: null,
      durationS: null,
      blurhash: null,
      takenInApp: false,
      capturedAt: null,
      urlThumb: null,
      urlCard: null,
      urlFull: null,
    });

    const missing = await app.inject({
      method: 'POST',
      url: `/v1/media/${MEDIA_ID_1}/complete`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {},
    });
    expect(missing.statusCode).toBe(400);

    s3.putFakeObject(objectKey, {
      contentLength: 4096,
      contentType: 'image/jpeg',
    });

    const ok = await app.inject({
      method: 'POST',
      url: `/v1/media/${MEDIA_ID_1}/complete`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {},
    });
    expect(ok.statusCode).toBe(202);
    expect(ok.json().data).toEqual({ id: MEDIA_ID_1, status: 'PROCESSING' });
    const jobs = queues.getJobs('media.process');
    expect(jobs).toHaveLength(1);
    expect(jobs[0]?.data.objectKey).toBe(objectKey);
  });

  it('prevents deleting last READY photo on ACTIVE listing and reorders media', async () => {
    mediaRows.push({
      id: MEDIA_ID_1,
      listingId: LISTING_ID,
      type: 'IMAGE',
      status: 'READY',
      sortOrder: 0,
      objectKeyRaw: `raw/${OWNER_ID}/${MEDIA_ID_1}.jpg`,
      mimeType: 'image/jpeg',
      sizeBytes: 1000,
      width: 800,
      height: 600,
      durationS: null,
      blurhash: 'abc',
      takenInApp: false,
      capturedAt: null,
      urlThumb: 'https://cdn.onwaymarket.in/t1.webp',
      urlCard: 'https://cdn.onwaymarket.in/c1.webp',
      urlFull: 'https://cdn.onwaymarket.in/f1.webp',
    });

    const blockedDelete = await app.inject({
      method: 'DELETE',
      url: `/v1/media/${MEDIA_ID_1}`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(blockedDelete.statusCode).toBe(409);
    expect(blockedDelete.json().error.code).toBe('INVALID_STATE_TRANSITION');

    mediaRows.push({
      id: MEDIA_ID_2,
      listingId: LISTING_ID,
      type: 'IMAGE',
      status: 'READY',
      sortOrder: 1,
      objectKeyRaw: `raw/${OWNER_ID}/${MEDIA_ID_2}.jpg`,
      mimeType: 'image/jpeg',
      sizeBytes: 1000,
      width: 800,
      height: 600,
      durationS: null,
      blurhash: 'def',
      takenInApp: false,
      capturedAt: null,
      urlThumb: 'https://cdn.onwaymarket.in/t2.webp',
      urlCard: 'https://cdn.onwaymarket.in/c2.webp',
      urlFull: 'https://cdn.onwaymarket.in/f2.webp',
    });

    const badOrder = await app.inject({
      method: 'PATCH',
      url: `/v1/listings/${LISTING_ID}/media/order`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { mediaIds: [MEDIA_ID_1] },
    });
    expect(badOrder.statusCode).toBe(400);

    const goodOrder = await app.inject({
      method: 'PATCH',
      url: `/v1/listings/${LISTING_ID}/media/order`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { mediaIds: [MEDIA_ID_2, MEDIA_ID_1] },
    });
    expect(goodOrder.statusCode).toBe(200);
    expect(goodOrder.json().data.map((m: { id: string }) => m.id)).toEqual([
      MEDIA_ID_2,
      MEDIA_ID_1,
    ]);

    const okDelete = await app.inject({
      method: 'DELETE',
      url: `/v1/media/${MEDIA_ID_1}`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(okDelete.statusCode).toBe(200);
    expect(okDelete.json().data).toEqual({ deleted: true });
  });
});

// ============================================================================
// P1-API-02 — Map Viewport Clustering, Tile Cache & Routing ETA
// ============================================================================

describe('P1-API-02 map viewport & routing client', () => {
  it('caches viewport tiles for 45s, enforces <= 15% promoted cap, and never leaks exact location or APPROXIMATE boundary', async () => {
    const redis = createInMemoryRedis();
    const setSpy = vi.spyOn(redis, 'set');
    const boundaryPoly = {
      type: 'Polygon' as const,
      coordinates: [
        [
          [76.88, 8.55],
          [76.881, 8.55],
          [76.881, 8.551],
          [76.88, 8.55],
        ],
      ],
    };

    const queryViewport = vi.fn(async (): Promise<MapViewportResult> => {
      // 20 pins, all marked promoted in raw DB result -> cap MUST clamp to floor(20 * 0.15) = 3
      const pins = Array.from({ length: 20 }, (_, i) => ({
        listingId: `10000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
        publicCode: `SX-7K3P${String(i).padStart(2, '0')}`,
        modeKey: i === 0 ? 'real_estate' : i === 1 ? 'real_estate' : 'motors',
        categoryKey:
          i <= 1 ? 'real_estate.land' : 'motors.bike',
        listingType: 'SALE' as const,
        title: `Listing ${i}`,
        priceInr: 500_000 + i * 1000,
        priceVerdict: 'GOOD' as const,
        locationPrecision: i === 0 ? ('EXACT' as const) : ('APPROXIMATE' as const),
        point: { lat: 8.5581 + i * 0.001, lng: 76.8816 + i * 0.001 },
        publicLat: 8.5581 + i * 0.001,
        publicLng: 76.8816 + i * 0.001,
        isPromoted: true,
        boostPlan: 'TOP_7D' as const,
        isNewSince: false,
        hasBoundary: i <= 1,
        boundary: i <= 1 ? boundaryPoly : null,
        boundaryAreaCent: i <= 1 ? 5 : null,
        thumbUrl: null,
      }));
      return {
        kind: 'PINS',
        zoom: 15,
        totalInViewport: 20,
        clusters: [],
        pins,
      };
    });

    const app = await buildApp({
      prisma: {} as PrismaClient,
      redis,
      s3: createInMemoryS3Service(),
      queues: createInMemoryQueueRegistry(),
      disableDefaultRoutes: true,
      logger: false,
    });
    await app.register(mapRoutes, { queryViewport });
    await app.ready();

    const url =
      '/v1/map/listings?bbox=76.85,8.53,76.92,8.59&zoom=15&mode=all';
    const first = await app.inject({ method: 'GET', url });
    expect(first.statusCode).toBe(200);
    const data = first.json().data;
    expect(data.pins).toHaveLength(20);
    // <= 15% of 20 === 3
    expect(data.pins.filter((p: { isPromoted: boolean }) => p.isPromoted).length).toBe(3);
    // Only pin 0 (real_estate + EXACT + zoom >= 14) carries boundary
    expect(data.pins[0].boundary).toEqual(boundaryPoly);
    expect(data.pins[1].boundary).toBeUndefined();
    // Never exposes raw `location` field
    expect(data.pins[0].location).toBeUndefined();
    expect(data.pins[0].publicLocation).toBeDefined();

    // Verify stampede lock (SET NX PX 3000) & 45s cache TTL
    expect(setSpy).toHaveBeenCalledWith(
      expect.stringContaining('lock:map:tile:'),
      '1',
      'PX',
      3000,
      'NX',
    );
    expect(setSpy).toHaveBeenCalledWith(
      expect.stringContaining('map:tile:'),
      expect.any(String),
      'EX',
      MAP_TILE_CACHE_TTL_SEC,
    );

    // Second request hits Redis tile cache
    const second = await app.inject({ method: 'GET', url });
    expect(second.statusCode).toBe(200);
    expect(queryViewport).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid attr.* filter keys and gracefully falls back to geodesic metres on routing failure', async () => {
    expect(() =>
      parseAttributeFilters({ 'attr.bad-key!': '1' }),
    ).toThrow(/Invalid attribute filter key/);

    const origin = { lat: 8.5581, lng: 76.8816 };
    const dest = { lat: 8.5681, lng: 76.8916 };
    const expectedGeodesic = haversineDistanceMeters(origin, dest);

    const failingClient = createRoutingClient({
      baseUrl: 'http://routing.local',
      timeoutMs: 200,
      fetchFn: vi.fn(async () => {
        throw new Error('ECONNREFUSED');
      }) as unknown as typeof fetch,
    });
    const fallback = await failingClient.batchDistancesAndEtas(
      origin,
      [dest],
      'car',
    );
    expect(fallback[0]?.source).toBe('geodesic');
    expect(fallback[0]?.distanceMeters).toBe(expectedGeodesic);
    expect(fallback[0]?.etaMinutes).toBeGreaterThanOrEqual(1);

    const okClient = createRoutingClient({
      baseUrl: 'http://routing.local',
      fetchFn: vi.fn(async () => ({
        ok: true,
        json: async () => ({
          code: 'Ok',
          distances: [[0, 2450]],
          durations: [[0, 420]],
        }),
      })) as unknown as typeof fetch,
    });
    const routed = await okClient.batchDistancesAndEtas(origin, [dest], 'car');
    expect(routed[0]).toEqual({
      distanceMeters: 2450,
      etaMinutes: 7,
      source: 'routing',
    });
  });
});

// ============================================================================
// P1-API-03 — Socket.IO `/rt` Auth Handshake, Rooms & Broadcaster
// ============================================================================

describe('P1-API-03 Socket.IO /rt realtime gateway', () => {
  function createFakeSocket(token?: string) {
    const rooms = new Set<string>();
    const handlers = new Map<string, (...args: unknown[]) => unknown>();
    const emitted: Array<{ room: string; event: string; payload: unknown }> = [];

    const socket = {
      id: 'sock-1',
      handshake: { auth: token ? { token } : {} },
      data: {} as Record<string, unknown>,
      rooms,
      join: vi.fn(async (room: string) => {
        rooms.add(room);
      }),
      leave: vi.fn(async (room: string) => {
        rooms.delete(room);
      }),
      on: vi.fn((event: string, fn: (...args: unknown[]) => unknown) => {
        handlers.set(event, fn);
      }),
      to: vi.fn((room: string) => ({
        emit: (event: string, payload: unknown) => {
          emitted.push({ room, event, payload });
        },
      })),
      emit: vi.fn(),
    };

    return { socket: socket as unknown as Socket, rooms, handlers, emitted };
  }

  it('validates JWT handshake, rejects expired/inactive, auto-joins user room & sets presence', async () => {
    const redis = createInMemoryRedis();
    const middleware = createRtAuthMiddleware({
      jwtAccessSecret: TEST_JWT_SECRET,
      redis,
      checkUserActive: async (uid) => uid === OWNER_ID,
    });

    // Missing token
    const sMissing = createFakeSocket();
    const nextMissing = vi.fn();
    await middleware(sMissing.socket, nextMissing);
    expect(nextMissing.mock.calls[0]?.[0]?.message).toBe('UNAUTHORIZED');

    // Expired token
    const expired = await makeToken(OWNER_ID, -60);
    const sExpired = createFakeSocket(expired);
    const nextExpired = vi.fn();
    await middleware(sExpired.socket, nextExpired);
    expect(nextExpired.mock.calls[0]?.[0]?.message).toBe('TOKEN_EXPIRED');

    // Inactive user
    const inactiveTok = await makeToken(OTHER_USER_ID);
    const sInactive = createFakeSocket(inactiveTok);
    const nextInactive = vi.fn();
    await middleware(sInactive.socket, nextInactive);
    expect(nextInactive.mock.calls[0]?.[0]?.message).toBe('FORBIDDEN');

    // Valid token
    const validTok = await makeToken(OWNER_ID);
    const sValid = createFakeSocket(validTok);
    const nextValid = vi.fn();
    await middleware(sValid.socket, nextValid);
    expect(nextValid).toHaveBeenCalledWith();
    expect(sValid.rooms.has(rtUserRoom(OWNER_ID))).toBe(true);
    expect(await redis.get(presenceRedisKey(OWNER_ID))).toBe('1');
    expect(await redis.ttl(presenceRedisKey(OWNER_ID))).toBeGreaterThan(0);
    expect(await redis.ttl(presenceRedisKey(OWNER_ID))).toBeLessThanOrEqual(
      PRESENCE_TTL_SEC,
    );
  });

  it('authorizes conversation join/leave, typing, read:ack, presence:ping & auth:refresh', async () => {
    const redis = createInMemoryRedis();
    const onReadAck = vi.fn(async () => undefined);
    const onPresenceUpdate = vi.fn(async () => undefined);
    const accessChecker: ConversationAccessChecker = {
      canAccessConversation: async (userId, convId) => {
        if (userId === OWNER_ID && convId === CONV_ID) {
          return { allowed: true };
        }
        return { allowed: false, code: 'FORBIDDEN', reason: 'Denied' };
      },
    };

    const { socket, rooms, handlers, emitted } = createFakeSocket();
    (socket.data as { userId?: string }).userId = OWNER_ID;

    registerRtRoomHandlers(socket, {
      auth: { jwtAccessSecret: TEST_JWT_SECRET, redis },
      accessChecker,
      redis,
      onReadAck,
      onPresenceUpdate,
      typingThrottleMs: 10,
      typingAutoClearMs: 5000,
    });

    // Denied join for unknown conversation
    const ackDenied = vi.fn();
    await handlers.get(RT_CLIENT_EVENTS.CONVERSATION_JOIN)?.(
      { conversationId: OTHER_USER_ID },
      ackDenied,
    );
    expect(ackDenied).toHaveBeenCalledWith(
      expect.objectContaining({ ok: false, code: 'FORBIDDEN' }),
    );

    // Typing before join rejected
    const ackTypingBefore = vi.fn();
    handlers.get(RT_CLIENT_EVENTS.TYPING)?.(
      { conversationId: CONV_ID, isTyping: true },
      ackTypingBefore,
    );
    expect(ackTypingBefore).toHaveBeenCalledWith(
      expect.objectContaining({ ok: false, code: 'FORBIDDEN' }),
    );

    // Allowed join
    const ackJoin = vi.fn();
    await handlers.get(RT_CLIENT_EVENTS.CONVERSATION_JOIN)?.(
      { conversationId: CONV_ID },
      ackJoin,
    );
    expect(ackJoin).toHaveBeenCalledWith({ ok: true });
    expect(rooms.has(rtConversationRoom(CONV_ID))).toBe(true);

    // Typing broadcast
    const ackTyping = vi.fn();
    handlers.get(RT_CLIENT_EVENTS.TYPING)?.(
      { conversationId: CONV_ID, isTyping: true },
      ackTyping,
    );
    expect(ackTyping).toHaveBeenCalledWith({ ok: true });
    expect(emitted).toContainEqual({
      room: rtConversationRoom(CONV_ID),
      event: RT_SERVER_EVENTS.TYPING,
      payload: { conversationId: CONV_ID, userId: OWNER_ID, isTyping: true },
    });

    // read:ack
    const ackRead = vi.fn();
    await handlers.get(RT_CLIENT_EVENTS.READ_ACK)?.(
      { conversationId: CONV_ID, lastReadMessageId: MSG_ID },
      ackRead,
    );
    expect(ackRead).toHaveBeenCalledWith({ ok: true });
    expect(onReadAck).toHaveBeenCalledWith({
      userId: OWNER_ID,
      conversationId: CONV_ID,
      lastReadMessageId: MSG_ID,
    });

    // presence:ping
    const ackPing = vi.fn();
    await handlers.get(RT_CLIENT_EVENTS.PRESENCE_PING)?.({}, ackPing);
    expect(ackPing).toHaveBeenCalledWith({ ok: true });
    expect(onPresenceUpdate).toHaveBeenCalledWith(OWNER_ID);

    // auth:refresh rejects mismatched subject
    const otherTok = await makeToken(OTHER_USER_ID);
    const mismatchRes = await handleAuthRefresh(
      socket,
      { token: otherTok },
      { jwtAccessSecret: TEST_JWT_SECRET },
    );
    expect(mismatchRes.ok).toBe(false);
    if (!mismatchRes.ok) {
      expect(mismatchRes.code).toBe('FORBIDDEN');
    }

    // auth:refresh succeeds for same subject
    const renewedTok = await makeToken(OWNER_ID);
    const ackRefresh = vi.fn();
    await handlers.get(RT_CLIENT_EVENTS.AUTH_REFRESH)?.(
      { token: renewedTok },
      ackRefresh,
    );
    expect(ackRefresh).toHaveBeenCalledWith({ ok: true });

    // leave clears room
    const ackLeave = vi.fn();
    await handlers.get(RT_CLIENT_EVENTS.CONVERSATION_LEAVE)?.(
      { conversationId: CONV_ID },
      ackLeave,
    );
    expect(ackLeave).toHaveBeenCalledWith({ ok: true });
    expect(rooms.has(rtConversationRoom(CONV_ID))).toBe(false);
  });

  it('Broadcaster validates and fans out all canonical 00 §9 server events', () => {
    const calls: Array<{
      rooms: string | readonly string[];
      event: string;
      payload: unknown;
    }> = [];
    const target: RtEmitTarget = {
      to: (rooms) => ({
        emit: (event, payload) => {
          calls.push({ rooms, event, payload });
        },
      }),
    };
    const broadcaster = createBroadcaster(target);
    const nowIso = '2026-12-22T12:00:00.000Z';

    broadcaster.messageNew(CONV_ID, OTHER_USER_ID, {
      conversationId: CONV_ID,
      message: {
        id: MSG_ID,
        conversationId: CONV_ID,
        senderId: OWNER_ID,
        type: 'TEXT',
        body: 'Hi',
        riskWarnings: [],
        createdAt: nowIso,
      },
    });
    broadcaster.messageAck(OWNER_ID, {
      conversationId: CONV_ID,
      clientTempId: 'tmp-1',
      messageId: MSG_ID,
      createdAt: nowIso,
    });
    broadcaster.messageRead(CONV_ID, OTHER_USER_ID, {
      conversationId: CONV_ID,
      userId: OWNER_ID,
      lastReadMessageId: MSG_ID,
      readAt: nowIso,
    });
    broadcaster.typing(CONV_ID, {
      conversationId: CONV_ID,
      userId: OWNER_ID,
      isTyping: true,
    });
    broadcaster.offerUpdated(CONV_ID, OWNER_ID, OTHER_USER_ID, {
      conversationId: CONV_ID,
      offer: {
        id: OFFER_ID,
        conversationId: CONV_ID,
        senderId: OWNER_ID,
        amountInr: 45000,
        note: null,
        status: 'PENDING',
        counterOfId: null,
        expiresAt: nowIso,
        createdAt: nowIso,
        respondedAt: null,
      },
    });
    broadcaster.visitUpdated(CONV_ID, OWNER_ID, OTHER_USER_ID, {
      conversationId: CONV_ID,
      visit: {
        id: VISIT_ID,
        conversationId: CONV_ID,
        proposedById: OWNER_ID,
        scheduledAt: nowIso,
        status: 'PROPOSED',
        safeMeetSpot: null,
        customLocation: null,
        notes: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    });
    broadcaster.conversationUpdated(OWNER_ID, OTHER_USER_ID, {
      conversation: {
        id: CONV_ID,
        buyerId: OWNER_ID,
        sellerId: OTHER_USER_ID,
        status: 'OPEN',
        dealStage: 'NEGOTIATING',
        unreadCount: 1,
        lastMessageAt: nowIso,
        createdAt: nowIso,
      },
    });
    broadcaster.notificationNew(OWNER_ID, {
      notification: {
        id: NOTIF_ID,
        type: 'NEW_MESSAGE',
        title: 'New message',
        body: 'You have a message',
        deepLink: `sellox://deals/${CONV_ID}`,
        createdAt: nowIso,
      },
      unreadCount: 1,
    });
    broadcaster.agentActionNew(OWNER_ID, {
      agentAction: {
        id: ACTION_ID,
        kind: 'SEND_OFFER',
        status: 'PENDING',
        clientName: 'Claude',
        summary: 'Offer ₹45,000',
        payload: { amountInr: 45000 },
        listingId: LISTING_ID,
        resultEntityId: null,
        failureReason: null,
        expiresAt: nowIso,
        createdAt: nowIso,
        resolvedAt: null,
      },
    });
    broadcaster.agentActionUpdated(OWNER_ID, {
      agentAction: {
        id: ACTION_ID,
        kind: 'SEND_OFFER',
        status: 'APPROVED',
        clientName: 'Claude',
        summary: 'Offer ₹45,000',
        payload: { amountInr: 45000 },
        listingId: LISTING_ID,
        resultEntityId: OFFER_ID,
        failureReason: null,
        expiresAt: nowIso,
        createdAt: nowIso,
        resolvedAt: nowIso,
      },
    });
    broadcaster.listingStatusChanged(OTHER_USER_ID, [CONV_ID], {
      listingId: LISTING_ID,
      status: 'SOLD',
    });

    expect(calls).toHaveLength(11);
    expect(calls[0]?.rooms).toEqual([
      rtConversationRoom(CONV_ID),
      rtUserRoom(OTHER_USER_ID),
    ]);
    expect(calls[10]?.rooms).toEqual([
      rtUserRoom(OTHER_USER_ID),
      rtConversationRoom(CONV_ID),
    ]);
  });
});
