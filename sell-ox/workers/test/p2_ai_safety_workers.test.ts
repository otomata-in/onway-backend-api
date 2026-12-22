import { describe, expect, it, vi } from 'vitest';
import { EMBEDDING_DIM } from '@sellox/config';
import { RT_SERVER_EVENTS } from '@sellox/contracts/core';
import {
  buildListingEmbeddingUpsertSql,
  formatPgVectorLiteral,
  processListingEmbedJob,
  type ListingEmbedRepository,
  type ListingForEmbedRecord,
} from '../src/processors/listingEmbed.js';
import {
  processAiListingDraftJob,
  type AiListingDraftRepository,
} from '../src/processors/aiListingDraft.js';
import {
  processChatRiskScanJob,
  type ChatMessageForRiskScanRecord,
  type ChatRiskScanRepository,
} from '../src/processors/chatRiskScan.js';
import type { RealtimeSocketEmitter } from '../src/lib/socket-emitter.js';

function makeUnitVec(dim: number = EMBEDDING_DIM, seed: number = 1): number[] {
  const arr = Array.from({ length: dim }, (_, i) => ((i + seed) % 7 === 0 ? 1 : 0.1));
  const norm = Math.sqrt(arr.reduce((acc, v) => acc + v * v, 0));
  return arr.map((v) => v / norm);
}

function makeSocketEmitterMock(): RealtimeSocketEmitter & {
  emitted: Array<{ room: string; event: string; payload: unknown }>;
} {
  const emitted: Array<{ room: string; event: string; payload: unknown }> = [];
  return {
    emitted,
    emitToRoom(room: string, event: string, payload: unknown) {
      emitted.push({ room, event, payload });
    },
    emitToUser(userId: string, event: string, payload: unknown) {
      emitted.push({ room: `user:${userId}`, event, payload });
    },
    emitToConversation(conversationId: string, event: string, payload: unknown) {
      emitted.push({ room: `conversation:${conversationId}`, event, payload });
    },
    async close() {},
  } as unknown as RealtimeSocketEmitter & {
    emitted: Array<{ room: string; event: string; payload: unknown }>;
  };
}

describe('P2-WRK-01: listingEmbed processor', () => {
  const baseListing: ListingForEmbedRecord = {
    id: '11111111-1111-4111-8111-111111111111',
    status: 'ACTIVE',
    deletedAt: null,
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    title: '5 Cent Residential Plot Kazhakkoottam',
    description: 'Road access near Technopark',
    priceInr: 4000000,
    localityName: 'Kazhakkoottam',
    condition: null,
    attributes: { area_cents: 5, facing: 'east' },
    existingTextHash: null,
    hasExistingImageVec: false,
    coverMedia: {
      id: '22222222-2222-4222-8222-222222222222',
      objectKey: 'variants/listing/card_720.webp',
      mimeType: 'image/webp',
      sortOrder: 0,
    },
  };

  it('formats validated 768-dim vectors and builds parameterized pgvector SQL', () => {
    const vec = makeUnitVec();
    const literal = formatPgVectorLiteral(vec);
    expect(literal.startsWith('[')).toBe(true);
    expect(literal.endsWith(']')).toBe(true);
    expect(literal.split(',').length).toBe(EMBEDDING_DIM);

    const sql = buildListingEmbeddingUpsertSql({
      listingId: baseListing.id,
      modelName: 'text-embedding-004',
      textVec: vec,
      imageVec: vec,
      textHash: 'abc123',
    });
    expect(sql.sql).toContain('::vector');
    expect(sql.values).toContain(baseListing.id);
    expect(sql.values).toContain('text-embedding-004');

    expect(() => formatPgVectorLiteral([0.1, 0.2], EMBEDDING_DIM)).toThrow(/EMBEDDING_DIM_MISMATCH/);
    expect(() => formatPgVectorLiteral([Number.NaN, 0.2], 2)).toThrow(/EMBEDDING_NON_FINITE/);
  });

  it('embeds text and image and persists unit vectors via repo', async () => {
    const upsertSpy = vi.fn().mockResolvedValue(undefined);
    const repo: ListingEmbedRepository = {
      getListingForEmbed: vi.fn().mockResolvedValue(baseListing),
      upsertListingEmbedding: upsertSpy,
    };
    const intelligence = {
      embedListingText: vi.fn().mockResolvedValue({
        values: makeUnitVec(EMBEDDING_DIM, 2),
        modelName: 'text-embedding-004',
        dimensions: EMBEDDING_DIM,
      }),
      embedImage: vi.fn().mockResolvedValue({
        values: makeUnitVec(EMBEDDING_DIM, 3),
        modelName: 'multimodal-embed-001',
        dimensions: EMBEDDING_DIM,
      }),
    };

    const result = await processListingEmbedJob(
      { listingId: baseListing.id, triggeredBy: 'PUBLISH' },
      {
        repo,
        intelligence: intelligence as never,
        fetchImageBytes: vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3])),
      },
    );

    expect(result.skipped).toBe(false);
    expect(result.textEmbedded).toBe(true);
    expect(result.imageEmbedded).toBe(true);
    expect(result.dimensions).toBe(EMBEDDING_DIM);
    expect(upsertSpy).toHaveBeenCalledTimes(1);
    const call = upsertSpy.mock.calls[0]?.[0];
    expect(call.textVec).toHaveLength(EMBEDDING_DIM);
    expect(call.imageVec).toHaveLength(EMBEDDING_DIM);
  });

  it('skips deleted or missing listings gracefully', async () => {
    const repo: ListingEmbedRepository = {
      getListingForEmbed: vi.fn().mockResolvedValue(null),
      upsertListingEmbedding: vi.fn(),
    };
    const result = await processListingEmbedJob(
      { listingId: baseListing.id, triggeredBy: 'PUBLISH' },
      {
        repo,
        intelligence: {
          embedListingText: vi.fn(),
          embedImage: vi.fn(),
        } as never,
      },
    );
    expect(result.skipped).toBe(true);
    expect(result.reason).toBe('LISTING_NOT_FOUND');
    expect(repo.upsertListingEmbedding).not.toHaveBeenCalled();
  });
});

describe('P2-WRK-01: aiListingDraft processor', () => {
  const aiJobId = '33333333-3333-4333-8333-333333333333';
  const userId = '44444444-4444-4444-8444-444444444444';
  const mediaId = '55555555-5555-4555-8555-555555555555';

  it('transitions QUEUED -> RUNNING -> SUCCEEDED and notifies owner', async () => {
    const emitter = makeSocketEmitterMock();
    const repo: AiListingDraftRepository = {
      getAiJob: vi.fn().mockResolvedValue({ id: aiJobId, userId, status: 'QUEUED' }),
      markAiJobRunning: vi.fn().mockResolvedValue(undefined),
      markAiJobSucceeded: vi.fn().mockResolvedValue(undefined),
      markAiJobFailed: vi.fn().mockResolvedValue(undefined),
      getMediaRecords: vi.fn().mockResolvedValue([
        { id: mediaId, objectKey: 'raw/photo1.jpg', mimeType: 'image/jpeg' },
      ]),
      getCategoryCatalog: vi.fn().mockResolvedValue([]),
      createNotification: vi.fn().mockResolvedValue({ id: 'notif-1' }),
    };
    const intelligence = {
      draftListingFromImages: vi.fn().mockResolvedValue({
        suggestedCategoryKey: 'gadgets.phone',
        categoryConfidence: 0.92,
        listingType: 'SALE',
        title: { en: 'iPhone 14 Pro 256GB', ml: 'ഐഫോൺ 14 പ്രോ 256GB' },
        description: { en: 'Clean device with box', ml: 'ബോക്സ് ഉള്ള ഫോൺ' },
        condition: 'LIKE_NEW',
        attributes: { storage_gb: 256 },
        fieldConfidence: { storage_gb: 0.9 },
        missingRequiredKeys: [],
        detectedDefects: [],
        qualityWarnings: [],
        isStockPhotoSuspected: false,
        prohibitedFlag: false,
        tokensUsed: 120,
      }),
    };

    const result = await processAiListingDraftJob(
      { aiJobId, userId, mediaIds: [mediaId], language: 'en' },
      {
        repo,
        intelligence: intelligence as never,
        fetchImageBytes: vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3])),
        socketEmitter: emitter,
      },
    );

    expect(result.status).toBe('SUCCEEDED');
    expect(result.attempts).toBe(1);
    expect(result.notificationSent).toBe(true);
    expect(repo.markAiJobRunning).toHaveBeenCalledTimes(1);
    expect(repo.markAiJobSucceeded).toHaveBeenCalledTimes(1);
    expect(emitter.emitted.some((e) => e.room === `user:${userId}`)).toBe(true);
  });

  it('retries up to maxRetries (3) and marks FAILED when provider keeps throwing', async () => {
    const repo: AiListingDraftRepository = {
      getAiJob: vi.fn().mockResolvedValue({ id: aiJobId, userId, status: 'QUEUED' }),
      markAiJobRunning: vi.fn().mockResolvedValue(undefined),
      markAiJobSucceeded: vi.fn().mockResolvedValue(undefined),
      markAiJobFailed: vi.fn().mockResolvedValue(undefined),
      getMediaRecords: vi.fn().mockResolvedValue([
        { id: mediaId, objectKey: 'raw/photo1.jpg', mimeType: 'image/jpeg' },
      ]),
      getCategoryCatalog: vi.fn().mockResolvedValue([]),
    };
    const intelligence = {
      draftListingFromImages: vi.fn().mockRejectedValue(new Error('Gemini timeout')),
    };

    const result = await processAiListingDraftJob(
      { aiJobId, userId, mediaIds: [mediaId], language: 'ml' },
      {
        repo,
        intelligence: intelligence as never,
        fetchImageBytes: vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3])),
        maxRetries: 3,
        retryDelayMs: 0,
      },
    );

    expect(result.status).toBe('FAILED');
    expect(result.attempts).toBe(3);
    expect(repo.markAiJobFailed).toHaveBeenCalledTimes(1);
    expect(repo.markAiJobSucceeded).not.toHaveBeenCalled();
  });
});

describe('P2-WRK-04: chatRiskScan processor', () => {
  const baseMessage: ChatMessageForRiskScanRecord = {
    id: '66666666-6666-4666-8666-666666666666',
    conversationId: '77777777-7777-4777-8777-777777777777',
    senderId: '88888888-8888-4888-8888-888888888888',
    recipientId: '99999999-9999-4999-8999-999999999999',
    recipientLanguage: 'ml',
    senderRole: 'BUYER',
    type: 'TEXT',
    body: 'Scan this QR code and share OTP 458912 right now to receive advance payment',
    deletedAt: null,
    listingId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    listingCategoryKey: 'gadgets.phone',
    listingPriceInr: 45000,
    recentContextBodies: [],
    senderRecentConversationCount: 1,
  };

  it('appends localized Malayalam SYSTEM warning + SAFETY_ALERT push on scam signals', async () => {
    const emitter = makeSocketEmitterMock();
    const enqueuePush = vi.fn().mockResolvedValue(undefined);
    const repo: ChatRiskScanRepository = {
      getMessageForRiskScan: vi.fn().mockResolvedValue(baseMessage),
      createRiskSignal: vi.fn().mockResolvedValue({ id: 'sig-1' }),
      updateMessageRiskFlags: vi.fn().mockResolvedValue(undefined),
      createSystemWarningMessage: vi.fn().mockResolvedValue({
        id: 'sys-msg-1',
        conversationId: baseMessage.conversationId,
        body: 'സുരക്ഷാ മുന്നറിയിപ്പ്',
        createdAt: new Date(),
      }),
      createSafetyAlertNotification: vi.fn().mockResolvedValue({
        id: 'notif-safe-1',
        createdAt: new Date(),
      }),
    };

    const result = await processChatRiskScanJob(
      {
        messageId: baseMessage.id,
        conversationId: baseMessage.conversationId,
        senderId: baseMessage.senderId!,
      },
      { repo, socketEmitter: emitter, enqueuePush },
    );

    expect(result.skipped).toBe(false);
    expect(result.warningMessageCreated).toBe(true);
    expect(result.safetyAlertCreated).toBe(true);
    expect(result.pushEnqueued).toBe(true);
    expect(result.signalsDetected.length).toBeGreaterThan(0);
    expect(repo.createSystemWarningMessage).toHaveBeenCalledTimes(1);
    expect(repo.createSafetyAlertNotification).toHaveBeenCalledTimes(1);
    expect(enqueuePush).toHaveBeenCalledTimes(1);
    expect(
      emitter.emitted.some(
        (e) =>
          e.room === `conversation:${baseMessage.conversationId}` &&
          e.event === RT_SERVER_EVENTS.MESSAGE_NEW,
      ),
    ).toBe(true);
  });
});
