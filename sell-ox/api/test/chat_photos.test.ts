import type { PrismaClient } from '@sellox/db';
import type { ConversationService } from '@sellox/domain';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
} from '../src/app.js';
import conversationsRoutes from '../src/modules/conversations/routes.js';
import mediaRoutes from '../src/modules/media/routes.js';
import { createBroadcaster } from '../src/realtime/broadcaster.js';

const SENDER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_ID = '22222222-2222-4222-8222-222222222222';
const CONV_ID = '66666666-6666-4666-8666-666666666666';
const MSG_ID = '77777777-7777-4777-8777-777777777777';
const NOW = new Date('2027-01-02T06:00:00.000Z');
const VARIANTS = ['thumb_320', 'card_720', 'full_1440'];

const s3 = createInMemoryS3Service();
const queues = createInMemoryQueueRegistry();
const emitted: { event: string; payload: unknown }[] = [];
let storedMessages: Record<string, unknown>[] = [];

function putVariants(userId: string, mediaId: string): void {
  for (const variant of VARIANTS) {
    s3.putFakeObject(`uploads/${userId}/${mediaId}/${variant}.webp`, {
      contentLength: 10,
      contentType: 'image/webp',
    });
  }
}

function imageRow(mediaUrl: string | null, senderId = SENDER_ID) {
  return {
    id: MSG_ID,
    conversationId: CONV_ID,
    senderId,
    type: 'IMAGE',
    body: null,
    mediaUrl,
    riskFlags: [],
    clientMsgId: null,
    createdAt: NOW,
  };
}

async function makeApp() {
  const prisma = {
    user: {
      findUnique: vi.fn(async () => ({
        id: SENDER_ID,
        role: 'USER',
        createdAt: new Date('2025-01-01T00:00:00.000Z'),
      })),
    },
    listingMedia: { findUnique: vi.fn(async () => null) },
    conversation: {
      findUnique: vi.fn(async () => ({ id: CONV_ID, buyerId: SENDER_ID, sellerId: OTHER_ID })),
    },
    message: { findMany: vi.fn(async () => storedMessages) },
  } as unknown as PrismaClient;
  const conversationService = {
    sendMessage: vi.fn(async (input: { mediaId?: string }) => ({
      created: true,
      message: imageRow(input.mediaId ?? null),
      conversation: {
        id: CONV_ID,
        buyerId: SENDER_ID,
        sellerId: OTHER_ID,
        dealStage: 'ENQUIRY',
        buyerUnreadCount: 0,
        sellerUnreadCount: 1,
        lastMessageAt: NOW,
      },
    })),
  } as unknown as ConversationService;

  const app = await buildApp({
    prisma,
    redis: createInMemoryRedis(),
    queues,
    s3,
    disableDefaultRoutes: true,
    logger: false,
  });
  await app.register(mediaRoutes);
  await app.register(conversationsRoutes, {
    conversationService,
    broadcaster: createBroadcaster({
      to: () => ({ emit: (event, payload) => void emitted.push({ event, payload }) }),
    }),
  });
  await app.ready();
  const authorization = `Bearer ${await app.signAccessToken({
    userId: SENDER_ID,
    role: 'USER',
    sessionId: 's',
  })}`;

  return {
    app,
    presign: async () =>
      (
        await app.inject({
          method: 'POST',
          url: '/v1/media/upload-url',
          headers: { authorization },
          payload: { purpose: 'CHAT', type: 'IMAGE', mimeType: 'image/jpeg', sizeBytes: 1000 },
        })
      ).json().data as { mediaId: string; objectKey: string },
    complete: (mediaId: string) =>
      app.inject({
        method: 'POST',
        url: `/v1/media/${mediaId}/complete`,
        headers: { authorization },
        payload: {},
      }),
    send: (mediaId: string) =>
      app.inject({
        method: 'POST',
        url: `/v1/conversations/${CONV_ID}/messages`,
        headers: { authorization, 'idempotency-key': `k-${mediaId}` },
        payload: { type: 'IMAGE', mediaId },
      }),
    list: () =>
      app.inject({
        method: 'GET',
        url: `/v1/conversations/${CONV_ID}/messages`,
        headers: { authorization },
      }),
  };
}

beforeEach(() => {
  s3.clear();
  queues.clear();
  emitted.length = 0;
  storedMessages = [];
});

describe('chat photos', () => {
  it('uploads, processes and sends a photo that the other person can open', async () => {
    const api = await makeApp();
    const { mediaId, objectKey } = await api.presign();
    s3.putFakeObject(objectKey, { contentLength: 1000, contentType: 'image/jpeg' });

    const completing = api.complete(mediaId);
    await vi.waitFor(() => expect(queues.getJobs('media.process')).toHaveLength(1));
    expect(queues.getJobs('media.process')[0]!.data).toMatchObject({
      mediaId,
      listingId: null,
      userId: SENDER_ID,
      purpose: 'CHAT',
      objectKey,
    });
    putVariants(SENDER_ID, mediaId);
    await s3.deleteObject(objectKey);
    const completed = await completing;
    expect(completed.statusCode).toBe(202);
    expect(completed.json().data).toEqual({ id: mediaId, status: 'READY' });

    const sent = await api.send(mediaId);
    expect(sent.statusCode).toBe(201);
    const card: string = sent.json().data.media.variants.card720;
    expect(card).toContain(`/uploads/${SENDER_ID}/${mediaId}/card_720.webp?`);
    expect(card).toContain('X-Amz-Signature');
    expect(JSON.stringify(emitted.find((e) => e.event === 'message:new')?.payload)).toContain(card);

    storedMessages = [imageRow(mediaId)];
    expect((await api.list()).json().data[0].media.variants.card720).toBe(card);
    await api.app.close();
  });

  it('reports a file that is not a photo', async () => {
    const api = await makeApp();
    const { mediaId, objectKey } = await api.presign();
    s3.putFakeObject(objectKey, { contentLength: 1000, contentType: 'image/jpeg' });
    const completing = api.complete(mediaId);
    await vi.waitFor(() => expect(queues.getJobs('media.process')).toHaveLength(1));
    await s3.deleteObject(objectKey);
    const res = await completing;
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toContain('could not be read');
    await api.app.close();
  });

  it("refuses to complete or send someone else's photo", async () => {
    const api = await makeApp();
    const mediaId = '44444444-4444-4444-8444-444444444444';
    s3.putFakeObject(`raw/${OTHER_ID}/${mediaId}.jpg`, {
      contentLength: 1000,
      contentType: 'image/jpeg',
    });
    putVariants(OTHER_ID, mediaId);
    expect((await api.complete(mediaId)).statusCode).toBe(404);
    expect((await api.send(mediaId)).statusCode).toBe(400);
    await api.app.close();
  });

  it('keeps showing older messages that hold a complete URL', async () => {
    const api = await makeApp();
    storedMessages = [imageRow('https://images.example/a.jpg', OTHER_ID), imageRow(null)];
    const [withUrl, without] = (await api.list()).json().data;
    expect(withUrl.media.variants.full1440).toBe('https://images.example/a.jpg');
    expect(without.media).toBeNull();
    await api.app.close();
  });
});
