import { EMBEDDING_DIM } from '@sellox/config';
import {
  type AiJobStatus,
  RT_NAMESPACE,
  RT_SERVER_EVENTS,
  rtConversationRoom,
  rtUserRoom,
} from '@sellox/contracts/core';
import { createIntelligenceProvider, l2Norm } from '@sellox/intelligence';
import { describe, expect, it, vi } from 'vitest';
import { createRecordingSocketEmitter } from '../src/lib/socket-emitter.js';
import {
  type AiDraftStoredOutput,
  type AiListingDraftRepository,
  MAX_AI_DRAFT_RETRIES,
  processAiListingDraftJob,
} from '../src/processors/aiListingDraft.js';
import {
  type ChatRiskScanRepository,
  type ChatRiskSignalCreateInput,
  processChatRiskScanJob,
} from '../src/processors/chatRiskScan.js';
import {
  type ListingEmbedRepository,
  type ListingEmbeddingUpsertParams,
  buildListingEmbeddingUpsertSql,
  executeListingEmbeddingUpsert,
  formatPgVectorLiteral,
  processListingEmbedJob,
} from '../src/processors/listingEmbed.js';

const LISTING_ID = '11111111-1111-4111-8111-111111111111';
const MEDIA_ID = '22222222-2222-4222-8222-222222222222';
const AI_JOB_ID = '33333333-3333-4333-8333-333333333333';
const USER_ID = '44444444-4444-4444-8444-444444444444';
const RECIPIENT_ID = '55555555-5555-4555-8555-555555555555';
const CONVERSATION_ID = '66666666-6666-4666-8666-666666666666';
const MESSAGE_ID = '77777777-7777-4777-8777-777777777777';
const WARNING_MSG_ID = '88888888-8888-4888-8888-888888888888';
const ALERT_NOTIF_ID = '99999999-9999-4999-8999-999999999999';

const FIXED_NOW = new Date('2026-12-22T12:00:00.000Z');
const SAMPLE_IMAGE_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

describe('P2-WRK-01 & P2-WRK-04 — AI & Safety Workers', () => {
  describe('P2-WRK-01: listingEmbed processor', () => {
    it('formats 768-dim vectors and builds strictly parameterized Prisma.sql with ::vector casts', async () => {
      const vec = new Array<number>(EMBEDDING_DIM).fill(0);
      vec[0] = 1;
      const literal = formatPgVectorLiteral(vec);
      expect(literal.startsWith('[1,0,0,')).toBe(true);
      expect(literal.endsWith(']')).toBe(true);

      expect(() => formatPgVectorLiteral([0.1, 0.2])).toThrow(/EMBEDDING_DIM_MISMATCH/);
      const nanVec = [...vec];
      nanVec[5] = Number.NaN;
      expect(() => formatPgVectorLiteral(nanVec)).toThrow(/EMBEDDING_NON_FINITE/);

      const sql = buildListingEmbeddingUpsertSql({
        listingId: LISTING_ID,
        modelName: 'text-embedding-004',
        textVec: vec,
        imageVec: vec,
        textHash: 'abc123',
      });
      expect(sql.sql).toContain('::vector');
      expect(sql.sql).toContain('INSERT INTO listing_embeddings');
      expect(sql.values).toContain(LISTING_ID);
      expect(sql.values).toContain(literal);

      const $executeRaw = vi.fn().mockResolvedValue(1);
      await executeListingEmbeddingUpsert(
        { $executeRaw },
        {
          listingId: LISTING_ID,
          modelName: 'text-embedding-004',
          textVec: vec,
          imageVec: null,
          textHash: 'abc123',
        },
      );
      expect($executeRaw).toHaveBeenCalledTimes(1);
    });

    it('embeds listing text and cover photo into unit-norm 768-dim vectors', async () => {
      const intelligence = createIntelligenceProvider({ AI_PROVIDER: 'mock' });
      const upserts: ListingEmbeddingUpsertParams[] = [];

      const repo: ListingEmbedRepository = {
        async getListingForEmbed() {
          return {
            id: LISTING_ID,
            status: 'ACTIVE',
            deletedAt: null,
            modeKey: 'motors',
            categoryKey: 'motors.scooter',
            title: '2022 Honda Activa 6G DLX',
            description: 'Single owner, showroom serviced in Kazhakkoottam.',
            priceInr: 58000,
            localityName: 'Kazhakkoottam',
            condition: 'GOOD',
            attributes: { brand: 'Honda', year: 2022 },
            existingTextHash: null,
            hasExistingImageVec: false,
            coverMedia: {
              id: MEDIA_ID,
              objectKey: 'listings/activa/cover.webp',
              mimeType: 'image/webp',
              sortOrder: 0,
            },
          };
        },
        async upsertListingEmbedding(params) {
          upserts.push(params);
        },
      };

      const result = await processListingEmbedJob(
        { listingId: LISTING_ID, triggeredBy: 'PUBLISH' },
        {
          repo,
          intelligence,
          fetchImageBytes: async () => SAMPLE_IMAGE_BYTES,
        },
      );

      expect(result.skipped).toBe(false);
      expect(result.textEmbedded).toBe(true);
      expect(result.imageEmbedded).toBe(true);
      expect(result.dimensions).toBe(EMBEDDING_DIM);
      expect(upserts).toHaveLength(1);
      expect(upserts[0]!.textVec).toHaveLength(EMBEDDING_DIM);
      expect(upserts[0]!.imageVec).toHaveLength(EMBEDDING_DIM);
      expect(l2Norm(upserts[0]!.textVec!)).toBeCloseTo(1.0, 5);
      expect(l2Norm(upserts[0]!.imageVec!)).toBeCloseTo(1.0, 5);
    });

    it('skips missing and soft-deleted listings gracefully', async () => {
      const intelligence = createIntelligenceProvider({ AI_PROVIDER: 'mock' });
      const upsertSpy = vi.fn();

      const missingRes = await processListingEmbedJob(
        { listingId: LISTING_ID, triggeredBy: 'UPDATE' },
        {
          repo: {
            async getListingForEmbed() {
              return null;
            },
            upsertListingEmbedding: upsertSpy,
          },
          intelligence,
        },
      );
      expect(missingRes.skipped).toBe(true);
      expect(missingRes.reason).toBe('LISTING_NOT_FOUND');

      const deletedRes = await processListingEmbedJob(
        { listingId: LISTING_ID, triggeredBy: 'UPDATE' },
        {
          repo: {
            async getListingForEmbed() {
              return {
                id: LISTING_ID,
                status: 'REMOVED',
                deletedAt: FIXED_NOW,
                modeKey: 'gadgets',
                categoryKey: 'gadgets.mobile',
                title: 'Old phone',
                description: 'Removed listing',
                priceInr: 5000,
                localityName: null,
                condition: null,
                attributes: {},
                existingTextHash: null,
                hasExistingImageVec: false,
                coverMedia: null,
              };
            },
            upsertListingEmbedding: upsertSpy,
          },
          intelligence,
        },
      );
      expect(deletedRes.skipped).toBe(true);
      expect(deletedRes.reason).toBe('LISTING_DELETED');
      expect(upsertSpy).not.toHaveBeenCalled();
    });
  });

  describe('P2-WRK-01: aiListingDraft processor', () => {
    function createDraftRepo(initialStatus: AiJobStatus = 'QUEUED') {
      const transitions: AiJobStatus[] = [];
      let storedOutput: AiDraftStoredOutput | null = null;
      let storedError: string | null = null;
      let notificationCount = 0;

      const repo: AiListingDraftRepository = {
        async getAiJob() {
          return { id: AI_JOB_ID, userId: USER_ID, status: initialStatus };
        },
        async markAiJobRunning() {
          transitions.push('RUNNING');
        },
        async markAiJobSucceeded({ outputJson }) {
          transitions.push('SUCCEEDED');
          storedOutput = outputJson;
        },
        async markAiJobFailed({ errorText }) {
          transitions.push('FAILED');
          storedError = errorText;
        },
        async getMediaRecords() {
          return [
            {
              id: MEDIA_ID,
              objectKey: 'drafts/u1/photo1.jpg',
              mimeType: 'image/jpeg',
            },
          ];
        },
        async getCategoryCatalog() {
          return [];
        },
        async createNotification() {
          notificationCount += 1;
          return { id: ALERT_NOTIF_ID };
        },
      };

      return {
        repo,
        transitions,
        getStoredOutput: () => storedOutput,
        getStoredError: () => storedError,
        getNotificationCount: () => notificationCount,
      };
    }

    it('transitions AiJob RUNNING -> SUCCEEDED, stores bilingual draft + qualityWarnings + confidenceMap, and emits /rt notification', async () => {
      const intelligence = createIntelligenceProvider({ AI_PROVIDER: 'mock' });
      const socket = createRecordingSocketEmitter();
      const state = createDraftRepo('QUEUED');

      const result = await processAiListingDraftJob(
        {
          aiJobId: AI_JOB_ID,
          userId: USER_ID,
          mediaIds: [MEDIA_ID],
          modeHint: 'motors',
          language: 'en',
        },
        {
          repo: state.repo,
          intelligence,
          fetchImageBytes: async () => SAMPLE_IMAGE_BYTES,
          socketEmitter: socket.emitter,
          now: () => FIXED_NOW,
          retryDelayMs: 0,
        },
      );

      expect(result.status).toBe('SUCCEEDED');
      expect(result.attempts).toBe(1);
      expect(result.notificationSent).toBe(true);
      expect(state.transitions).toEqual(['RUNNING', 'SUCCEEDED']);

      const out = state.getStoredOutput();
      expect(out).not.toBeNull();
      expect(out!.title.en.length).toBeGreaterThan(0);
      expect(out!.title.ml.length).toBeGreaterThan(0);
      expect(out!.description.en.length).toBeGreaterThan(0);
      expect(out!.description.ml.length).toBeGreaterThan(0);
      expect(Array.isArray(out!.qualityWarnings)).toBe(true);
      expect(out!.confidenceMap).toEqual(out!.fieldConfidence);

      expect(state.getNotificationCount()).toBe(1);
      expect(socket.emitted).toHaveLength(1);
      expect(socket.emitted[0]!.namespace).toBe(RT_NAMESPACE);
      expect(socket.emitted[0]!.rooms).toEqual([rtUserRoom(USER_ID)]);
      expect(socket.emitted[0]!.event).toBe(RT_SERVER_EVENTS.NOTIFICATION_NEW);
    });

    it('caps retries at 3, transitions RUNNING -> FAILED, and emits Malayalam failure alert', async () => {
      const draftFn = vi.fn().mockRejectedValue(new Error('Gemini upstream 503'));
      const socket = createRecordingSocketEmitter();
      const state = createDraftRepo('QUEUED');

      const result = await processAiListingDraftJob(
        {
          aiJobId: AI_JOB_ID,
          userId: USER_ID,
          mediaIds: [MEDIA_ID],
          language: 'ml',
        },
        {
          repo: state.repo,
          intelligence: { draftListingFromImages: draftFn },
          fetchImageBytes: async () => SAMPLE_IMAGE_BYTES,
          socketEmitter: socket.emitter,
          now: () => FIXED_NOW,
          retryDelayMs: 0,
          maxRetries: 10, // should still be capped at MAX_AI_DRAFT_RETRIES (3)
        },
      );

      expect(draftFn).toHaveBeenCalledTimes(MAX_AI_DRAFT_RETRIES);
      expect(result.status).toBe('FAILED');
      expect(result.attempts).toBe(MAX_AI_DRAFT_RETRIES);
      expect(result.notificationSent).toBe(true);
      expect(state.transitions).toEqual(['RUNNING', 'FAILED']);
      expect(state.getStoredError()).toContain('Gemini upstream 503');
      expect(socket.emitted).toHaveLength(1);
      expect(socket.emitted[0]!.event).toBe(RT_SERVER_EVENTS.NOTIFICATION_NEW);
    });
  });

  describe('P2-WRK-04: chatRiskScan processor', () => {
    it('detects Manglish/UPI/QR scam, appends localized SYSTEM warning (message:new) and SAFETY_ALERT + push', async () => {
      const signals: ChatRiskSignalCreateInput[] = [];
      let flaggedMessageFlags: readonly string[] = [];
      let warningBody = '';
      const enqueuePush = vi.fn().mockResolvedValue(undefined);
      const socket = createRecordingSocketEmitter();

      const repo: ChatRiskScanRepository = {
        async getMessageForRiskScan() {
          return {
            id: MESSAGE_ID,
            conversationId: CONVERSATION_ID,
            senderId: USER_ID,
            recipientId: RECIPIENT_ID,
            recipientLanguage: 'ml',
            senderRole: 'BUYER',
            type: 'TEXT',
            body: 'Njan army transfer aanu, paisa kittan ee qr scan cheyyu, share otp fast',
            deletedAt: null,
            listingId: LISTING_ID,
            listingCategoryKey: 'gadgets.mobile',
            listingPriceInr: 45000,
            recentContextBodies: [],
            senderRecentConversationCount: 1,
          };
        },
        async createRiskSignal(input) {
          signals.push(input);
          return { id: `sig-${signals.length}` };
        },
        async updateMessageRiskFlags({ riskFlags }) {
          flaggedMessageFlags = riskFlags;
        },
        async createSystemWarningMessage({ body }) {
          warningBody = body;
          return {
            id: WARNING_MSG_ID,
            conversationId: CONVERSATION_ID,
            body,
            createdAt: FIXED_NOW,
          };
        },
        async createSafetyAlertNotification() {
          return { id: ALERT_NOTIF_ID, createdAt: FIXED_NOW };
        },
      };

      const result = await processChatRiskScanJob(
        {
          messageId: MESSAGE_ID,
          conversationId: CONVERSATION_ID,
          senderId: USER_ID,
        },
        {
          repo,
          socketEmitter: socket.emitter,
          enqueuePush,
          intelligence: {
            scoreChatRisk: vi.fn().mockRejectedValue(new Error('AI timeout')),
          },
        },
      );

      expect(result.skipped).toBe(false);
      expect(result.warningMessageCreated).toBe(true);
      expect(result.safetyAlertCreated).toBe(true);
      expect(result.pushEnqueued).toBe(true);
      expect(result.signalsDetected).toContain('CHAT_OTP_REQUEST');
      expect(result.signalsDetected).toContain('CHAT_PAYMENT_QR');
      expect(result.signalsDetected).toContain('CHAT_ADVANCE_PAYMENT');
      expect(flaggedMessageFlags.length).toBeGreaterThanOrEqual(3);
      expect(warningBody).toContain('സുരക്ഷാ മുന്നറിയിപ്പ്');

      // Socket emits: message:new to conversation + notification:new to recipient
      expect(socket.emitted).toHaveLength(2);
      expect(socket.emitted[0]!.rooms).toEqual([rtConversationRoom(CONVERSATION_ID)]);
      expect(socket.emitted[0]!.event).toBe(RT_SERVER_EVENTS.MESSAGE_NEW);
      expect(socket.emitted[1]!.rooms).toEqual([rtUserRoom(RECIPIENT_ID)]);
      expect(socket.emitted[1]!.event).toBe(RT_SERVER_EVENTS.NOTIFICATION_NEW);

      expect(enqueuePush).toHaveBeenCalledTimes(1);
      expect(enqueuePush).toHaveBeenCalledWith(
        expect.objectContaining({
          notificationId: ALERT_NOTIF_ID,
          userId: RECIPIENT_ID,
          type: 'SAFETY_ALERT',
          bypassQuietHours: true,
          deepLink: `sellox://chats/${CONVERSATION_ID}`,
        }),
      );
    });

    it('flags MASS_MESSAGING velocity and leaves benign messages unwarned', async () => {
      const signals: ChatRiskSignalCreateInput[] = [];
      const enqueuePush = vi.fn().mockResolvedValue(undefined);
      const socket = createRecordingSocketEmitter();

      const baseRepo: ChatRiskScanRepository = {
        async getMessageForRiskScan() {
          return {
            id: MESSAGE_ID,
            conversationId: CONVERSATION_ID,
            senderId: USER_ID,
            recipientId: RECIPIENT_ID,
            recipientLanguage: 'en',
            senderRole: 'BUYER',
            type: 'TEXT',
            body: 'Hi, is this available?',
            deletedAt: null,
            listingId: LISTING_ID,
            listingCategoryKey: 'furniture.sofa',
            listingPriceInr: 12000,
            recentContextBodies: [],
            senderRecentConversationCount: 1,
          };
        },
        async createRiskSignal(input) {
          signals.push(input);
          return { id: `sig-${signals.length}` };
        },
        async updateMessageRiskFlags() {},
        async createSystemWarningMessage({ body }) {
          return {
            id: WARNING_MSG_ID,
            conversationId: CONVERSATION_ID,
            body,
            createdAt: FIXED_NOW,
          };
        },
        async createSafetyAlertNotification() {
          return { id: ALERT_NOTIF_ID, createdAt: FIXED_NOW };
        },
      };

      const benignRes = await processChatRiskScanJob(
        { messageId: MESSAGE_ID, conversationId: CONVERSATION_ID, senderId: USER_ID },
        { repo: baseRepo, socketEmitter: socket.emitter, enqueuePush },
      );
      expect(benignRes.signalsDetected).toEqual([]);
      expect(benignRes.warningMessageCreated).toBe(false);
      expect(enqueuePush).not.toHaveBeenCalled();

      const massRes = await processChatRiskScanJob(
        { messageId: MESSAGE_ID, conversationId: CONVERSATION_ID, senderId: USER_ID },
        {
          repo: {
            ...baseRepo,
            async getMessageForRiskScan() {
              const base = await baseRepo.getMessageForRiskScan(MESSAGE_ID);
              return { ...base!, senderRecentConversationCount: 8 };
            },
          },
          socketEmitter: socket.emitter,
          enqueuePush,
        },
      );
      expect(massRes.signalsDetected).toContain('MASS_MESSAGING');
      expect(massRes.warningMessageCreated).toBe(true);
      expect(massRes.safetyAlertCreated).toBe(true);
    });
  });
});
