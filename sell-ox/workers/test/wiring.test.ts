import { EventEmitter } from 'node:events';
import { QUEUE_NAMES } from '@sellox/contracts/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type AllPhase1SchedulerQueues,
  type AllPhase2SchedulerQueues,
  INTEL_AGGREGATE_CRON_PATTERN,
  INTEL_AGGREGATE_SCHEDULER_ID,
  type ManagedWorkerLike,
  PHASE1_PROCESSOR_SPECS,
  PHASE1_SCHEDULER_SPECS,
  PHASE2_PROCESSOR_SPECS,
  PHASE2_SCHEDULER_SPECS,
  WorkerHost,
  createWorkerHealthServer,
  registerAllPhase1Schedulers,
  registerAllPhase2Schedulers,
  registerIntelScheduler,
} from '../src/index.js';

function createFakeSchedulerQueue() {
  const calls: Array<{
    schedulerId: string;
    repeat: { readonly pattern: string; readonly tz?: string };
    template: { readonly name: string; readonly data: unknown; readonly opts?: unknown };
  }> = [];

  return {
    calls,
    async upsertJobScheduler(
      schedulerId: string,
      repeat: { readonly pattern: string; readonly tz?: string },
      template: { readonly name: string; readonly data: unknown; readonly opts?: unknown },
    ) {
      calls.push({ schedulerId, repeat, template });
      return { id: schedulerId };
    },
  };
}

describe('P1-WRK-06: Workers processor registry, singleton schedulers, health server & SIGTERM drain', () => {
  const openHealthServers: Array<{ close(): Promise<void> }> = [];

  afterEach(async () => {
    while (openHealthServers.length > 0) {
      const server = openHealthServers.pop();
      if (server) {
        await server.close();
      }
    }
  });

  it('defines all 9 canonical Phase 1 BullMQ processor specs with positive concurrencies', () => {
    const queueNames = PHASE1_PROCESSOR_SPECS.map((s) => s.queueName);
    expect(queueNames).toEqual([
      QUEUE_NAMES.MEDIA_PROCESS,
      QUEUE_NAMES.MEDIA_GC,
      QUEUE_NAMES.ALERTS_MATCH,
      QUEUE_NAMES.ALERTS_DIGEST,
      QUEUE_NAMES.LISTING_EXPIRE,
      QUEUE_NAMES.NOTIFICATIONS_PUSH,
      QUEUE_NAMES.LISTING_RISK_SCAN,
      QUEUE_NAMES.MCP_AUDIT_ROLLUP,
      QUEUE_NAMES.MEDIA_PURGE,
    ]);
    for (const spec of PHASE1_PROCESSOR_SPECS) {
      expect(spec.concurrency).toBeGreaterThanOrEqual(1);
    }
  });

  it('idempotently upserts all 4 singleton Phase 1 Job Schedulers with canonical cron schedules', async () => {
    const queues: AllPhase1SchedulerQueues = {
      [QUEUE_NAMES.MEDIA_GC]: createFakeSchedulerQueue(),
      [QUEUE_NAMES.LISTING_EXPIRE]: createFakeSchedulerQueue(),
      [QUEUE_NAMES.ALERTS_DIGEST]: createFakeSchedulerQueue(),
      [QUEUE_NAMES.MCP_AUDIT_ROLLUP]: createFakeSchedulerQueue(),
    };

    const fixedNow = () => new Date('2026-12-22T06:00:00.000Z');
    const summary = await registerAllPhase1Schedulers(queues, { now: fixedNow });

    expect(summary).toHaveLength(4);
    expect(PHASE1_SCHEDULER_SPECS).toHaveLength(4);

    expect(summary).toEqual([
      {
        queueName: QUEUE_NAMES.MEDIA_GC,
        schedulerId: 'media-gc-singleton',
        pattern: '0 */6 * * *',
        tz: 'UTC',
      },
      {
        queueName: QUEUE_NAMES.LISTING_EXPIRE,
        schedulerId: 'listing-expire-singleton',
        pattern: '0 * * * *',
        tz: 'UTC',
      },
      {
        queueName: QUEUE_NAMES.ALERTS_DIGEST,
        schedulerId: 'alerts-digest-daily-singleton',
        pattern: '30 2 * * *',
        tz: 'UTC',
      },
      {
        queueName: QUEUE_NAMES.MCP_AUDIT_ROLLUP,
        schedulerId: 'mcp-audit-rollup-singleton',
        pattern: '5 0 * * *',
        tz: 'UTC',
      },
    ]);
  });

  it('serves /health, /healthz, /readyz (200 healthy, 503 draining or failed check) and 404 otherwise', async () => {
    let draining = false;
    let redisOk = true;

    const healthServer = createWorkerHealthServer({
      isDraining: () => draining,
      getRegisteredQueues: () => [QUEUE_NAMES.MEDIA_PROCESS, QUEUE_NAMES.LISTING_EXPIRE],
      checks: {
        redis: async () => {
          if (!redisOk) {
            throw new Error('Redis disconnected');
          }
        },
      },
    });
    openHealthServers.push(healthServer);

    const bound = await healthServer.listen(0, '127.0.0.1');

    const healthResp = await fetch(`${bound.url}/health`);
    expect(healthResp.status).toBe(200);
    expect(await healthResp.json()).toMatchObject({
      status: 'ok',
      service: 'sellox-workers',
      draining: false,
      queues: [QUEUE_NAMES.MEDIA_PROCESS, QUEUE_NAMES.LISTING_EXPIRE],
    });

    const healthzResp = await fetch(`${bound.url}/healthz`);
    expect(healthzResp.status).toBe(200);

    const readyOk = await fetch(`${bound.url}/readyz`);
    expect(readyOk.status).toBe(200);
    expect(await readyOk.json()).toMatchObject({
      status: 'ready',
      checks: { redis: { ok: true } },
    });

    redisOk = false;
    const readyFail = await fetch(`${bound.url}/readyz`);
    expect(readyFail.status).toBe(503);
    expect(await readyFail.json()).toMatchObject({
      status: 'unready',
      checks: { redis: { ok: false } },
    });

    redisOk = true;
    draining = true;
    const readyDraining = await fetch(`${bound.url}/readyz`);
    expect(readyDraining.status).toBe(503);
    expect(await readyDraining.json()).toMatchObject({
      status: 'draining',
      draining: true,
    });

    const notFound = await fetch(`${bound.url}/does-not-exist`);
    expect(notFound.status).toBe(404);
  });

  it('drains all registered workers cleanly on SIGTERM', async () => {
    const host = new WorkerHost({ drainTimeoutMs: 2_000 });
    const fakeWorkers: ManagedWorkerLike[] = PHASE1_PROCESSOR_SPECS.map((spec) => ({
      name: spec.queueName,
      close: vi.fn(async () => undefined),
      on: vi.fn(),
    }));

    for (const worker of fakeWorkers) {
      host.registerWorker(worker.name, worker);
    }
    expect(host.listRegisteredQueues()).toHaveLength(9);

    const target = new EventEmitter();
    const drainPromise = new Promise<{ drained: boolean; timedOut: boolean; closedWorkers: number; reason: string }>(
      (resolve) => {
        host.attachSignalHandlers(target, (res) => resolve(res));
      },
    );

    target.emit('SIGTERM');
    const result = await drainPromise;

    expect(result.drained).toBe(true);
    expect(result.timedOut).toBe(false);
    expect(result.closedWorkers).toBe(9);
    expect(result.reason).toBe('SIGTERM');
    for (const worker of fakeWorkers) {
      expect(worker.close).toHaveBeenCalledWith(false);
    }
  });

  it('defines all 7 canonical Phase 2 BullMQ processor specs with positive concurrencies', () => {
    const queueNames = PHASE2_PROCESSOR_SPECS.map((s) => s.queueName);
    expect(queueNames).toEqual([
      QUEUE_NAMES.LISTING_EMBED,
      QUEUE_NAMES.AI_LISTING_DRAFT,
      QUEUE_NAMES.CHAT_RISK_SCAN,
      QUEUE_NAMES.LISTING_PRICE_EVAL,
      QUEUE_NAMES.INTEL_AGGREGATE,
      QUEUE_NAMES.OFFER_EXPIRE,
      QUEUE_NAMES.AGENT_ACTIONS_EXPIRE,
    ]);
    for (const spec of PHASE2_PROCESSOR_SPECS) {
      expect(spec.concurrency).toBeGreaterThanOrEqual(1);
    }
  });

  it('idempotently upserts Phase 2 singleton Job Schedulers (intelScheduler + p2Schedulers)', async () => {
    const fixedNow = () => new Date('2026-12-22T06:00:00.000Z');
    const intelQueue = createFakeSchedulerQueue();
    const intelSummary = await registerIntelScheduler(intelQueue, { now: fixedNow });

    expect(intelSummary).toEqual({
      queueName: QUEUE_NAMES.INTEL_AGGREGATE,
      schedulerId: INTEL_AGGREGATE_SCHEDULER_ID,
      pattern: INTEL_AGGREGATE_CRON_PATTERN,
      tz: 'UTC',
    });

    const p2Queues: AllPhase2SchedulerQueues = {
      [QUEUE_NAMES.OFFER_EXPIRE]: createFakeSchedulerQueue(),
      [QUEUE_NAMES.AGENT_ACTIONS_EXPIRE]: createFakeSchedulerQueue(),
      [QUEUE_NAMES.ALERTS_DIGEST]: createFakeSchedulerQueue(),
    };
    const p2Summary = await registerAllPhase2Schedulers(p2Queues, { now: fixedNow });

    expect(p2Summary).toHaveLength(3);
    expect(PHASE2_SCHEDULER_SPECS).toHaveLength(3);
    expect(p2Summary).toEqual([
      {
        queueName: QUEUE_NAMES.OFFER_EXPIRE,
        schedulerId: 'offer-expire-singleton',
        pattern: '*/15 * * * *',
        tz: 'UTC',
      },
      {
        queueName: QUEUE_NAMES.AGENT_ACTIONS_EXPIRE,
        schedulerId: 'agent-actions-expire-singleton',
        pattern: '*/15 * * * *',
        tz: 'UTC',
      },
      {
        queueName: QUEUE_NAMES.ALERTS_DIGEST,
        schedulerId: 'alerts-digest-weekly-singleton',
        pattern: '30 2 * * 1',
        tz: 'UTC',
      },
    ]);
  });
});

