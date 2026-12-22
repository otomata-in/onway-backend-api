import { EventEmitter } from 'node:events';
import { Writable } from 'node:stream';
import { createLogger } from '@sellox/config';
import { QUEUE_NAMES, RT_NAMESPACE, RT_SERVER_EVENTS } from '@sellox/contracts/core';
import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_WORKER_JOB_OPTIONS,
  type ManagedWorkerLike,
  PROCESSED_VARIANT_CACHE_CONTROL,
  RealtimeSocketEmitter,
  WORKER_DLQ_RETENTION_SECONDS,
  WORKER_DRAIN_TIMEOUT_MS,
  WorkerHost,
  buildWorkerRedisOptions,
  createInMemoryWorkerRedis,
  createInMemoryWorkerS3Adapter,
  createJobLogger,
  createRecordingSocketEmitter,
  createWorkerRedisConnection,
  extractJobOtelContext,
  parseTraceparent,
  withJobOtelPayload,
} from '../src/index.js';

function createCapturingLogger(): {
  readonly logger: ReturnType<typeof createLogger>;
  readonly entries: Record<string, unknown>[];
} {
  const entries: Record<string, unknown>[] = [];
  const destination = new Writable({
    write(chunk, _encoding, callback) {
      const lines = chunk.toString('utf8').split('\n').filter(Boolean);
      for (const line of lines) {
        entries.push(JSON.parse(line) as Record<string, unknown>);
      }
      callback();
    },
  });

  const logger = createLogger({
    service: 'sellox-workers-test',
    env: 'test',
    level: 'debug',
    destination,
  });

  return { logger, entries };
}

describe('P1-WRK-01 — BullMQ Workers Bootstrap, Redis, Socket Emitter, S3 & OTel', () => {
  describe('buildWorkerRedisOptions & createWorkerRedisConnection', () => {
    it('enforces maxRetriesPerRequest: null and enableReadyCheck: false for BullMQ & Upstash TLS', () => {
      const opts = buildWorkerRedisOptions(
        'rediss://default:upstashSecretToken@apn1-singapore.upstash.io:6379/2',
        {
          // Caller attempts to override BullMQ-mandatory settings; builder must lock them
          maxRetriesPerRequest: 5,
          enableReadyCheck: true,
          connectionName: 'sellox-workers-test',
        },
      );

      expect(opts.host).toBe('apn1-singapore.upstash.io');
      expect(opts.port).toBe(6379);
      expect(opts.username).toBe('default');
      expect(opts.password).toBe('upstashSecretToken');
      expect(opts.db).toBe(2);
      expect(opts.tls).toEqual({});
      expect(opts.maxRetriesPerRequest).toBeNull();
      expect(opts.enableReadyCheck).toBe(false);
      expect(opts.connectionName).toBe('sellox-workers-test');
    });

    it('accepts injectable mock Redis connections and rejects non-compliant mock options', async () => {
      const mockRedis = createInMemoryWorkerRedis('redis://127.0.0.1:6382');
      expect(mockRedis.options.maxRetriesPerRequest).toBeNull();
      expect(mockRedis.options.enableReadyCheck).toBe(false);

      const conn = createWorkerRedisConnection({ client: mockRedis });
      expect(await conn.ping()).toBe('PONG');

      const badClient = {
        ...mockRedis,
        options: { maxRetriesPerRequest: 3, enableReadyCheck: true },
      };
      expect(() => createWorkerRedisConnection({ client: badClient })).toThrow(
        /maxRetriesPerRequest: null/,
      );
    });
  });

  describe('RealtimeSocketEmitter (/rt namespace & Zod payload validation)', () => {
    it('validates payloads via parseRtServerPayload and routes to user:{id} and conversation:{id} rooms on /rt', () => {
      const { emitter, emitted } = createRecordingSocketEmitter();
      const sellerId = 'a1b2c3d4-0000-4000-8000-000000000001';
      const conversationId = 'c1d2e3f4-0000-4000-8000-000000000010';
      const listingId = 'b1c2d3e4-0000-4000-8000-000000000022';

      emitter.emitToUser(sellerId, RT_SERVER_EVENTS.LISTING_STATUS_CHANGED, {
        listingId,
        status: 'PENDING_REVIEW',
        reason: 'Auto-held by risk scan',
      });

      emitter.emitToConversation(conversationId, RT_SERVER_EVENTS.MESSAGE_NEW, {
        conversationId,
        message: {
          id: '11111111-2222-4333-8444-555555555555',
          conversationId,
          senderId: null,
          type: 'SYSTEM',
          body: 'Never pay advance deposits before inspecting an item in person.',
          riskWarnings: [
            {
              signal: 'CHAT_ADVANCE_PAYMENT',
              bannerText: 'Advance payment warning',
            },
          ],
          createdAt: '2026-12-22T10:00:00.000Z',
        },
      });

      expect(emitted).toHaveLength(2);
      expect(emitted[0]).toEqual({
        namespace: RT_NAMESPACE,
        rooms: [`user:${sellerId}`],
        event: 'listing:status_changed',
        payload: {
          listingId,
          status: 'PENDING_REVIEW',
          reason: 'Auto-held by risk scan',
        },
      });
      expect(emitted[1]?.namespace).toBe('/rt');
      expect(emitted[1]?.rooms).toEqual([`conversation:${conversationId}`]);
      expect(emitted[1]?.event).toBe('message:new');
    });

    it('publishes Socket.IO packets over Redis pub/sub when wired to WorkerRedisClientLike and rejects malformed payloads', () => {
      const mockRedis = createInMemoryWorkerRedis();
      const emitter = new RealtimeSocketEmitter({ redis: mockRedis });
      const userId = 'a1b2c3d4-0000-4000-8000-000000000009';

      emitter.emitToUser(userId, RT_SERVER_EVENTS.NOTIFICATION_NEW, {
        notification: {
          id: '22222222-3333-4444-8555-666666666666',
          type: 'NEW_MATCH',
          title: 'New match near Kazhakkoottam',
          body: '2022 Honda Activa 6G listed at ₹52,000',
          deepLink: 'sellox://listing/SX-7K3P9Q',
          createdAt: '2026-12-22T10:05:00.000Z',
        },
        unreadCount: 3,
      });

      expect(mockRedis.publishedMessages).toHaveLength(1);
      expect(mockRedis.publishedMessages[0]?.channel).toContain('/rt');

      // Invalid deepLink (not sellox://) must be rejected before publishing
      expect(() =>
        emitter.emitToUser(userId, RT_SERVER_EVENTS.NOTIFICATION_NEW, {
          notification: {
            id: '22222222-3333-4444-8555-666666666666',
            type: 'NEW_MATCH',
            title: 'Bad link',
            body: 'Body',
            deepLink: 'https://evil.example/phish',
            createdAt: '2026-12-22T10:05:00.000Z',
          },
        }),
      ).toThrow();
      expect(mockRedis.publishedMessages).toHaveLength(1);
    });
  });

  describe('WorkerS3Adapter (getObjectBuffer, putProcessedVariant, deleteObjects)', () => {
    it('downloads raw buffers, writes immutable WebP variants, and batch-deletes keys', async () => {
      const s3 = createInMemoryWorkerS3Adapter({
        bucket: 'sellox-media-test',
        cdnBaseUrl: 'https://cdn-staging.sellox.app/',
      });

      const rawBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
      s3.putRawObject('uploads/u1/m1/orig', rawBytes, 'image/jpeg');

      const downloaded = await s3.getObjectBuffer('uploads/u1/m1/orig');
      expect(downloaded.buffer.equals(rawBytes)).toBe(true);
      expect(downloaded.contentType).toBe('image/jpeg');

      const webpVariant = Buffer.from('RIFF----WEBPVP8 ');
      const uploaded = await s3.putProcessedVariant({
        key: '/listings/l1/m1/card_720.webp',
        body: webpVariant,
      });

      expect(uploaded.key).toBe('listings/l1/m1/card_720.webp');
      expect(uploaded.cacheControl).toBe(PROCESSED_VARIANT_CACHE_CONTROL);
      expect(uploaded.cacheControl).toBe('public, max-age=31536000, immutable');
      expect(uploaded.contentType).toBe('image/webp');
      expect(uploaded.publicUrl).toBe(
        'https://cdn-staging.sellox.app/listings/l1/m1/card_720.webp',
      );

      const deleted = await s3.deleteObjects(['uploads/u1/m1/orig', 'non-existent-key']);
      expect(deleted.deletedCount).toBe(1);
      expect(deleted.errors).toEqual([]);
      expect(s3.listKeys()).toEqual(['listings/l1/m1/card_720.webp']);
    });
  });

  describe('OpenTelemetry BullMQ context extraction & Pino child logger', () => {
    it('extracts _otel.traceparent and requestId, preserves traceId, and binds child Pino fields', () => {
      const upstreamTraceId = '4bf92f3577b34da6a3ce929d0e0e4736';
      const upstreamSpanId = '00f067aa0ba902b7';
      const upstreamTraceparent = `00-${upstreamTraceId}-${upstreamSpanId}-01`;

      const parsed = parseTraceparent(upstreamTraceparent);
      expect(parsed).toEqual({
        version: '00',
        traceId: upstreamTraceId,
        parentSpanId: upstreamSpanId,
        traceFlags: '01',
      });

      const jobData = {
        listingId: 'b1c2d3e4-0000-4000-8000-000000000022',
        triggeredBy: 'PUBLISH',
        _otel: {
          traceparent: upstreamTraceparent,
          requestId: 'req_01JSELLOXTRACE001',
        },
      };

      const trace = extractJobOtelContext(jobData);
      expect(trace.traceId).toBe(upstreamTraceId);
      expect(trace.parentSpanId).toBe(upstreamSpanId);
      expect(trace.spanId).toMatch(/^[\da-f]{16}$/);
      expect(trace.spanId).not.toBe(upstreamSpanId);
      expect(trace.requestId).toBe('req_01JSELLOXTRACE001');

      const chained = withJobOtelPayload({ notificationId: 'n1' }, trace);
      expect(chained._otel.traceparent).toBe(trace.traceparent);
      expect(chained._otel.requestId).toBe('req_01JSELLOXTRACE001');

      const { logger: baseLogger, entries } = createCapturingLogger();
      const { logger: jobLogger } = createJobLogger(
        baseLogger,
        {
          id: 'embed:123',
          name: 'listing.embed',
          attemptsMade: 1,
          data: jobData,
        },
        QUEUE_NAMES.LISTING_EMBED,
      );

      jobLogger.info('Embedding generated');
      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({
        queueName: 'listing.embed',
        jobId: 'embed:123',
        attempt: 2,
        requestId: 'req_01JSELLOXTRACE001',
        traceId: upstreamTraceId,
        parentSpanId: upstreamSpanId,
        msg: 'Embedding generated',
      });
    });

    it('falls back cleanly when _otel.traceparent is absent or malformed', () => {
      expect(parseTraceparent('ff-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01')).toBeNull();
      expect(parseTraceparent('00-00000000000000000000000000000000-00f067aa0ba902b7-01')).toBeNull();

      const fallback = extractJobOtelContext(
        { mediaId: 'm1' },
        { queueName: 'media.process', jobId: 'media-42' },
      );
      expect(fallback.traceId).toMatch(/^[\da-f]{32}$/);
      expect(fallback.parentSpanId).toBeNull();
      expect(fallback.requestId).toBe('job_media.process_media-42');
    });
  });

  describe('WorkerHost 7d DLQ telemetry & bounded 25s SIGTERM drain lifecycle', () => {
    it('configures 7d DLQ retention defaults, records DLQ exhaustion metrics, and drains on SIGTERM', async () => {
      expect(WORKER_DLQ_RETENTION_SECONDS).toBe(604_800);
      expect(WORKER_DRAIN_TIMEOUT_MS).toBe(25_000);
      expect(DEFAULT_WORKER_JOB_OPTIONS.removeOnFail).toEqual({
        age: 604_800,
        count: 5_000,
      });

      const { logger, entries } = createCapturingLogger();
      const signalBus = new EventEmitter();
      const host = new WorkerHost({ logger });

      const closeSpyA = vi.fn(async () => undefined);
      const closeSpyB = vi.fn(async () => undefined);
      const emitterA = new EventEmitter();

      const workerA: ManagedWorkerLike = {
        name: QUEUE_NAMES.MEDIA_PROCESS,
        close: closeSpyA,
        on: emitterA.on.bind(emitterA),
      };
      const workerB: ManagedWorkerLike = {
        name: QUEUE_NAMES.ALERTS_MATCH,
        close: closeSpyB,
      };

      host.registerWorker(QUEUE_NAMES.MEDIA_PROCESS, workerA);
      host.registerWorker(QUEUE_NAMES.ALERTS_MATCH, workerB);
      expect(host.listRegisteredQueues()).toEqual(['media.process', 'alerts.match']);

      // 1st failure (attempt 1 of 3) -> retry warning, not yet DLQ
      emitterA.emit(
        'failed',
        {
          id: 'media:001',
          attemptsMade: 1,
          opts: { attempts: 3 },
          data: { _otel: { requestId: 'req_dlq_test' } },
        },
        new Error('Transient R2 timeout'),
      );
      expect(host.getDlqMetrics()).toEqual({
        totalFailedEvents: 1,
        totalDlqExhausted: 0,
        dlqByQueue: {},
      });

      // Final failure (attempt 3 of 3) -> enters 7d DLQ retention
      emitterA.emit(
        'failed',
        {
          id: 'media:001',
          attemptsMade: 3,
          opts: { attempts: 3 },
          data: { _otel: { requestId: 'req_dlq_test' } },
        },
        new Error('Corrupt image stream'),
      );
      expect(host.getDlqMetrics()).toEqual({
        totalFailedEvents: 2,
        totalDlqExhausted: 1,
        dlqByQueue: { 'media.process': 1 },
      });
      expect(entries.some((e) => e.event === 'bullmq_dlq_exhausted')).toBe(true);

      // Trigger SIGTERM and verify graceful worker.close() drain
      let drainCompletedResult: Awaited<ReturnType<WorkerHost['shutdown']>> | undefined;
      const drainDone = new Promise<void>((resolve) => {
        host.attachSignalHandlers(signalBus, (res) => {
          drainCompletedResult = res;
          resolve();
        });
      });

      signalBus.emit('SIGTERM');
      await drainDone;

      expect(closeSpyA).toHaveBeenCalledTimes(1);
      expect(closeSpyA).toHaveBeenCalledWith(false);
      expect(closeSpyB).toHaveBeenCalledTimes(1);
      expect(drainCompletedResult).toMatchObject({
        drained: true,
        timedOut: false,
        closedWorkers: 2,
        reason: 'SIGTERM',
      });
    });

    it('enforces bounded drain timeout and force-closes stuck workers when drain exceeds timeout', async () => {
      const { logger } = createCapturingLogger();
      const host = new WorkerHost({
        logger,
        drainTimeoutMs: 40,
      });

      const closeCalls: boolean[] = [];
      const stuckWorker: ManagedWorkerLike = {
        name: QUEUE_NAMES.INTEL_AGGREGATE,
        close: (force = false) => {
          closeCalls.push(force);
          if (!force) {
            return new Promise<void>(() => {
              // Simulates a wedged worker exceeding drainTimeoutMs
            });
          }
          return Promise.resolve();
        },
      };

      host.registerWorker(QUEUE_NAMES.INTEL_AGGREGATE, stuckWorker);
      const result = await host.shutdown('SIGTERM');

      expect(result.timedOut).toBe(true);
      expect(result.drained).toBe(false);
      expect(result.closedWorkers).toBe(1);
      expect(closeCalls).toEqual([false, true]);
    });
  });
});
