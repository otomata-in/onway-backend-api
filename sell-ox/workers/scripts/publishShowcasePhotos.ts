/**
 * Publishes the showcase catalogue photos through the normal media pipeline
 * (EXIF strip, thumb/card/full WebP, BlurHash, pHash) into public object storage.
 *
 * It never touches the database: it writes `results.json`, which feeds
 * `packages/db/prisma/seed_data/showcase_photos.json`.
 *
 * Usage (on the server, env loaded):
 *   pnpm exec tsx scripts/publishShowcasePhotos.ts <dir with photos.json + image files>
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createWorkerS3Adapter } from '../src/lib/s3.js';
import { type MediaProcessReadyUpdate, processMediaJob } from '../src/processors/mediaProcess.js';

interface PhotoInput {
  readonly key: string;
  readonly sort: number;
  readonly file: string;
  readonly listingId: string;
  readonly mediaId: string;
}

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env ${name}`);
  return value;
}

const dir = process.argv[2];
if (!dir) throw new Error('Pass the photo folder');

const photos = JSON.parse(await readFile(path.join(dir, 'photos.json'), 'utf8')) as PhotoInput[];
const s3 = createWorkerS3Adapter({
  endpoint: env('S3_ENDPOINT'),
  region: env('S3_REGION'),
  bucket: env('S3_BUCKET'),
  accessKeyId: env('S3_ACCESS_KEY_ID'),
  secretAccessKey: env('S3_SECRET_ACCESS_KEY'),
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  cdnBaseUrl: env('CDN_BASE_URL'),
});

const results: Record<string, unknown>[] = [];
for (const photo of photos) {
  const buffer = await readFile(path.join(dir, path.basename(photo.file)));
  let ready: MediaProcessReadyUpdate | undefined;
  const outcome = await processMediaJob(
    {
      mediaId: photo.mediaId,
      listingId: photo.listingId,
      userId: '90000000-0000-4000-8000-000000000001',
      purpose: 'LISTING',
      objectKey: `staging-showcase/${photo.key}/${String(photo.sort)}`,
      type: 'IMAGE',
    },
    {
      s3: {
        ...s3,
        getObjectBuffer: async (key) => ({
          buffer,
          key,
          bucket: s3.bucket,
          contentLength: buffer.length,
        }),
        deleteObjects: async () => ({ deletedCount: 0, errors: [] }),
      },
      repo: {
        markReady: async (update) => {
          ready = update;
        },
        markRejected: async () => undefined,
      },
    },
  );
  if (outcome.status !== 'READY' || !ready) {
    throw new Error(`${photo.key}/${String(photo.sort)} rejected: ${JSON.stringify(outcome)}`);
  }
  results.push({
    key: photo.key,
    sort: photo.sort,
    listingId: photo.listingId,
    mediaId: photo.mediaId,
    urlThumb: ready.urlThumb,
    urlCard: ready.urlCard,
    urlFull: ready.urlFull,
    width: ready.width,
    height: ready.height,
    sizeBytes: buffer.length,
    phash: ready.phash.toString(),
    blurhash: ready.blurhash,
  });
}
await writeFile(path.join(dir, 'results.json'), JSON.stringify(results, null, 1));
s3.destroy();
console.log(`published ${String(results.length)} photos`);
