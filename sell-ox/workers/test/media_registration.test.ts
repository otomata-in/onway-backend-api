import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import { registerMediaProcessor } from '../src/index.js';

type Handler = (payload: unknown, ctx: unknown) => Promise<unknown>;

const PAYLOAD = {
  mediaId: '11111111-1111-4111-8111-111111111111',
  userId: '22222222-2222-4222-8222-222222222222',
  listingId: '33333333-3333-4333-8333-333333333333',
  objectKey: 'raw/photo.png',
  type: 'IMAGE',
  purpose: 'LISTING',
};

function setup(getObject: () => Promise<unknown>) {
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() };
  const repo = {
    markReady: vi.fn(async () => ({ listingId: PAYLOAD.listingId, listingStatus: 'DRAFT' })),
    markRejected: vi.fn(async () => undefined),
    markFailed: vi.fn(async () => undefined),
  };
  const s3 = {
    getObjectBuffer: vi.fn(getObject),
    putProcessedVariant: vi.fn(async ({ key }: { key: string }) => ({
      key,
      url: `https://cdn.test/${key}`,
    })),
    deleteRawObject: vi.fn(async () => undefined),
  };
  let handler: Handler | undefined;
  const host = { registerQueueProcessor: (_q: string, h: Handler) => void (handler = h) };
  registerMediaProcessor(host as never, { s3, repo, logger } as never);
  const run = (attemptsMade: number) =>
    handler!(PAYLOAD, { logger, trace: undefined, job: { attemptsMade, opts: { attempts: 3 } } });
  return { repo, run };
}

describe('registerMediaProcessor', () => {
  it('returns a result BullMQ can store as JSON', async () => {
    const buffer = await sharp({
      create: { width: 900, height: 700, channels: 3, background: '#8a5a2b' },
    })
      .png()
      .toBuffer();
    const { repo, run } = setup(async () => ({
      buffer,
      contentLength: buffer.length,
      contentType: 'image/png',
    }));
    const result = await run(0);
    expect(result).toMatchObject({ status: 'READY' });
    expect(() => JSON.stringify(result)).not.toThrow();
    expect(repo.markFailed).not.toHaveBeenCalled();
  });

  it('marks the photo failed only after the last attempt', async () => {
    const { repo, run } = setup(async () => {
      throw new Error('storage unavailable');
    });
    await expect(run(0)).rejects.toThrow('storage unavailable');
    expect(repo.markFailed).not.toHaveBeenCalled();
    await expect(run(2)).rejects.toThrow('storage unavailable');
    expect(repo.markFailed).toHaveBeenCalledWith(PAYLOAD.mediaId);
  });
});
