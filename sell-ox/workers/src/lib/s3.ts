import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { MEDIA_LIMITS } from '@sellox/config';

/**
 * Canonical 1-year immutable Cache-Control header applied to all processed WebP/MP4
 * public variants written to Cloudflare R2 / MinIO (`02 §7`, `04 §3.3`, `13 §5.5`).
 */
export const PROCESSED_VARIANT_CACHE_CONTROL = 'public, max-age=31536000, immutable' as const;

const S3_DELETE_BATCH_LIMIT = 1000;

export interface GetObjectBufferOptions {
  readonly bucket?: string;
  readonly maxBytes?: number;
}

export interface GetObjectBufferResult {
  readonly buffer: Buffer;
  readonly key: string;
  readonly bucket: string;
  readonly contentType?: string;
  readonly contentLength: number;
  readonly eTag?: string;
}

export interface PutProcessedVariantParams {
  readonly key: string;
  readonly body: Buffer | Uint8Array;
  readonly contentType?: string;
  readonly cacheControl?: string;
  readonly bucket?: string;
  readonly metadata?: Readonly<Record<string, string>>;
}

export interface PutProcessedVariantResult {
  readonly bucket: string;
  readonly key: string;
  readonly publicUrl: string;
  readonly contentType: string;
  readonly cacheControl: string;
  readonly sizeBytes: number;
  readonly eTag?: string;
}

export interface DeleteObjectsFailure {
  readonly key: string;
  readonly code?: string;
  readonly message?: string;
}

export interface DeleteObjectsResult {
  readonly deletedCount: number;
  readonly errors: readonly DeleteObjectsFailure[];
}

export interface WorkerS3Adapter {
  readonly client: S3Client | null;
  readonly bucket: string;
  readonly cdnBaseUrl: string;
  getObjectBuffer(key: string, options?: GetObjectBufferOptions): Promise<GetObjectBufferResult>;
  putProcessedVariant(params: PutProcessedVariantParams): Promise<PutProcessedVariantResult>;
  deleteObjects(keys: readonly string[], bucketOverride?: string): Promise<DeleteObjectsResult>;
  getPublicUrl(key: string): string;
  destroy(): void;
}

export interface CreateWorkerS3Options {
  readonly endpoint: string;
  readonly region: string;
  readonly bucket: string;
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
  readonly forcePathStyle?: boolean;
  readonly cdnBaseUrl: string;
  readonly client?: S3Client;
}

function normalizeObjectKey(key: string): string {
  const cleaned = key.trim().replace(/^\/+/, '');
  if (cleaned.length === 0) {
    throw new Error('S3 object key must be non-empty');
  }
  return cleaned;
}

async function bodyStreamToBuffer(body: unknown, maxBytes: number): Promise<Buffer> {
  if (!body) {
    throw new Error('S3 GetObject returned an empty response body');
  }

  if (Buffer.isBuffer(body)) {
    if (body.byteLength > maxBytes) {
      throw new Error(`S3 object size ${body.byteLength} bytes exceeds maxBytes ${maxBytes}`);
    }
    return body;
  }

  if (body instanceof Uint8Array) {
    if (body.byteLength > maxBytes) {
      throw new Error(`S3 object size ${body.byteLength} bytes exceeds maxBytes ${maxBytes}`);
    }
    return Buffer.from(body.buffer, body.byteOffset, body.byteLength);
  }

  const maybeTransform = body as { transformToByteArray?: () => Promise<Uint8Array> };
  if (
    typeof (body as AsyncIterable<unknown>)[Symbol.asyncIterator] === 'function'
  ) {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    for await (const chunk of body as AsyncIterable<Buffer | Uint8Array | string>) {
      const buf =
        typeof chunk === 'string'
          ? Buffer.from(chunk)
          : Buffer.isBuffer(chunk)
            ? chunk
            : Buffer.from(chunk);
      totalBytes += buf.byteLength;
      if (totalBytes > maxBytes) {
        throw new Error(`S3 object stream exceeded maxBytes limit of ${maxBytes} bytes`);
      }
      chunks.push(buf);
    }
    return Buffer.concat(chunks, totalBytes);
  }

  if (typeof maybeTransform.transformToByteArray === 'function') {
    const arr = await maybeTransform.transformToByteArray();
    if (arr.byteLength > maxBytes) {
      throw new Error(`S3 object size ${arr.byteLength} bytes exceeds maxBytes ${maxBytes}`);
    }
    return Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
  }

  throw new Error('Unsupported S3 GetObject Body stream implementation');
}

/**
 * Creates the `workers/` S3/R2 storage adapter for downloading raw private uploads,
 * writing EXIF-stripped immutable WebP/MP4 variants, and batch-purging objects.
 */
export function createWorkerS3Adapter(options: CreateWorkerS3Options): WorkerS3Adapter {
  const isLocalEndpoint =
    options.endpoint.includes('localhost') || options.endpoint.includes('127.0.0.1');
  const forcePathStyle = options.forcePathStyle ?? isLocalEndpoint;
  const cdnBaseUrl = options.cdnBaseUrl.replace(/\/+$/, '');

  const s3Client =
    options.client ??
    new S3Client({
      region: options.region,
      endpoint: options.endpoint,
      forcePathStyle,
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      credentials: {
        accessKeyId: options.accessKeyId,
        secretAccessKey: options.secretAccessKey,
      },
    });

  return {
    client: s3Client,
    bucket: options.bucket,
    cdnBaseUrl,

    async getObjectBuffer(
      key: string,
      opts?: GetObjectBufferOptions,
    ): Promise<GetObjectBufferResult> {
      const cleanKey = normalizeObjectKey(key);
      const targetBucket = opts?.bucket ?? options.bucket;
      const maxBytes = opts?.maxBytes ?? MEDIA_LIMITS.MAX_VIDEO_BYTES;

      const response = await s3Client.send(
        new GetObjectCommand({
          Bucket: targetBucket,
          Key: cleanKey,
        }),
      );

      if (response.ContentLength !== undefined && response.ContentLength > maxBytes) {
        throw new Error(
          `S3 object "${cleanKey}" ContentLength ${response.ContentLength} exceeds maxBytes ${maxBytes}`,
        );
      }

      const buffer = await bodyStreamToBuffer(response.Body, maxBytes);
      return {
        buffer,
        key: cleanKey,
        bucket: targetBucket,
        contentLength: buffer.byteLength,
        ...(response.ContentType !== undefined ? { contentType: response.ContentType } : {}),
        ...(response.ETag !== undefined ? { eTag: response.ETag } : {}),
      };
    },

    async putProcessedVariant(
      params: PutProcessedVariantParams,
    ): Promise<PutProcessedVariantResult> {
      const cleanKey = normalizeObjectKey(params.key);
      const targetBucket = params.bucket ?? options.bucket;
      const contentType = params.contentType ?? 'image/webp';
      const cacheControl = params.cacheControl ?? PROCESSED_VARIANT_CACHE_CONTROL;
      const bodyBuffer = Buffer.isBuffer(params.body) ? params.body : Buffer.from(params.body);

      const response = await s3Client.send(
        new PutObjectCommand({
          Bucket: targetBucket,
          Key: cleanKey,
          Body: bodyBuffer,
          ContentType: contentType,
          ContentLength: bodyBuffer.byteLength,
          CacheControl: cacheControl,
          ...(params.metadata !== undefined ? { Metadata: { ...params.metadata } } : {}),
        }),
      );

      return {
        bucket: targetBucket,
        key: cleanKey,
        publicUrl: `${cdnBaseUrl}/${cleanKey}`,
        contentType,
        cacheControl,
        sizeBytes: bodyBuffer.byteLength,
        ...(response.ETag !== undefined ? { eTag: response.ETag } : {}),
      };
    },

    async deleteObjects(
      keys: readonly string[],
      bucketOverride?: string,
    ): Promise<DeleteObjectsResult> {
      const normalizedKeys = Array.from(
        new Set(keys.map((k) => k.trim().replace(/^\/+/, '')).filter((k) => k.length > 0)),
      );
      if (normalizedKeys.length === 0) {
        return { deletedCount: 0, errors: [] };
      }

      const targetBucket = bucketOverride ?? options.bucket;
      let deletedCount = 0;
      const errors: DeleteObjectsFailure[] = [];

      for (let offset = 0; offset < normalizedKeys.length; offset += S3_DELETE_BATCH_LIMIT) {
        const chunk = normalizedKeys.slice(offset, offset + S3_DELETE_BATCH_LIMIT);
        const response = await s3Client.send(
          new DeleteObjectsCommand({
            Bucket: targetBucket,
            Delete: {
              Objects: chunk.map((Key) => ({ Key })),
              Quiet: true,
            },
          }),
        );

        const chunkFailures = response.Errors ?? [];
        for (const err of chunkFailures) {
          errors.push({
            key: err.Key ?? '<unknown>',
            ...(err.Code !== undefined ? { code: err.Code } : {}),
            ...(err.Message !== undefined ? { message: err.Message } : {}),
          });
        }
        deletedCount += Math.max(0, chunk.length - chunkFailures.length);
      }

      return {
        deletedCount,
        errors,
      };
    },

    getPublicUrl(key: string): string {
      const cleanKey = normalizeObjectKey(key);
      return `${cdnBaseUrl}/${cleanKey}`;
    },

    destroy(): void {
      s3Client.destroy();
    },
  };
}

export interface StoredInMemoryS3Object {
  readonly key: string;
  readonly body: Buffer;
  readonly contentType: string;
  readonly cacheControl?: string;
  readonly metadata?: Readonly<Record<string, string>>;
  readonly eTag: string;
}

export interface InMemoryWorkerS3Adapter extends WorkerS3Adapter {
  putRawObject(key: string, body: Buffer | Uint8Array | string, contentType?: string): void;
  inspectObject(key: string): StoredInMemoryS3Object | undefined;
  listKeys(): readonly string[];
  clear(): void;
}

/**
 * In-memory `WorkerS3Adapter` test double for fast unit tests without MinIO/R2 network I/O.
 */
export function createInMemoryWorkerS3Adapter(options?: {
  readonly bucket?: string;
  readonly cdnBaseUrl?: string;
}): InMemoryWorkerS3Adapter {
  const bucket = options?.bucket ?? 'sellox-media';
  const cdnBaseUrl = (options?.cdnBaseUrl ?? 'http://localhost:9020/sellox-media').replace(
    /\/+$/,
    '',
  );
  const store = new Map<string, StoredInMemoryS3Object>();
  let etagSeq = 0;

  return {
    client: null,
    bucket,
    cdnBaseUrl,

    putRawObject(key: string, body: Buffer | Uint8Array | string, contentType = 'image/jpeg'): void {
      const cleanKey = normalizeObjectKey(key);
      const buf =
        typeof body === 'string'
          ? Buffer.from(body)
          : Buffer.isBuffer(body)
            ? Buffer.from(body)
            : Buffer.from(body);
      etagSeq += 1;
      store.set(cleanKey, {
        key: cleanKey,
        body: buf,
        contentType,
        eTag: `"mem-etag-${etagSeq}"`,
      });
    },

    inspectObject(key: string): StoredInMemoryS3Object | undefined {
      return store.get(normalizeObjectKey(key));
    },

    listKeys(): readonly string[] {
      return Array.from(store.keys()).sort();
    },

    clear(): void {
      store.clear();
    },

    async getObjectBuffer(
      key: string,
      opts?: GetObjectBufferOptions,
    ): Promise<GetObjectBufferResult> {
      const cleanKey = normalizeObjectKey(key);
      const found = store.get(cleanKey);
      if (!found) {
        const err = new Error(`NoSuchKey: The specified key "${cleanKey}" does not exist.`);
        err.name = 'NoSuchKey';
        throw err;
      }
      const maxBytes = opts?.maxBytes ?? MEDIA_LIMITS.MAX_VIDEO_BYTES;
      if (found.body.byteLength > maxBytes) {
        throw new Error(
          `S3 object "${cleanKey}" size ${found.body.byteLength} exceeds maxBytes ${maxBytes}`,
        );
      }
      return {
        buffer: Buffer.from(found.body),
        key: cleanKey,
        bucket: opts?.bucket ?? bucket,
        contentType: found.contentType,
        contentLength: found.body.byteLength,
        eTag: found.eTag,
      };
    },

    async putProcessedVariant(
      params: PutProcessedVariantParams,
    ): Promise<PutProcessedVariantResult> {
      const cleanKey = normalizeObjectKey(params.key);
      const targetBucket = params.bucket ?? bucket;
      const contentType = params.contentType ?? 'image/webp';
      const cacheControl = params.cacheControl ?? PROCESSED_VARIANT_CACHE_CONTROL;
      const bodyBuffer = Buffer.isBuffer(params.body)
        ? Buffer.from(params.body)
        : Buffer.from(params.body);
      etagSeq += 1;
      const eTag = `"mem-etag-${etagSeq}"`;

      store.set(cleanKey, {
        key: cleanKey,
        body: bodyBuffer,
        contentType,
        cacheControl,
        ...(params.metadata !== undefined ? { metadata: { ...params.metadata } } : {}),
        eTag,
      });

      return {
        bucket: targetBucket,
        key: cleanKey,
        publicUrl: `${cdnBaseUrl}/${cleanKey}`,
        contentType,
        cacheControl,
        sizeBytes: bodyBuffer.byteLength,
        eTag,
      };
    },

    async deleteObjects(keys: readonly string[]): Promise<DeleteObjectsResult> {
      const normalized = Array.from(
        new Set(keys.map((k) => k.trim().replace(/^\/+/, '')).filter((k) => k.length > 0)),
      );
      let deletedCount = 0;
      for (const k of normalized) {
        if (store.delete(k)) {
          deletedCount += 1;
        }
      }
      return { deletedCount, errors: [] };
    },

    getPublicUrl(key: string): string {
      const cleanKey = normalizeObjectKey(key);
      return `${cdnBaseUrl}/${cleanKey}`;
    },

    destroy(): void {
      store.clear();
    },
  };
}
