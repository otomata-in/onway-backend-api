import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { MEDIA_LIMITS } from '@sellox/config';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { ApiHttpError } from './error-handler.js';

export interface CreatePresignedPutUrlParams {
  readonly key: string;
  readonly contentType: string;
  readonly contentLength?: number;
  readonly expiresInSec?: number;
  readonly bucket?: string;
  readonly metadata?: Readonly<Record<string, string>>;
}

export interface PresignedPutUrlResult {
  readonly uploadUrl: string;
  readonly bucket: string;
  readonly key: string;
  readonly expiresInSec: number;
  readonly headers: Readonly<Record<string, string>>;
}

export interface HeadObjectResult {
  readonly exists: boolean;
  readonly contentLength?: number;
  readonly contentType?: string;
  readonly eTag?: string;
  readonly lastModified?: Date;
}

export interface CreatePresignedFilePutUrlParams {
  readonly key: string;
  readonly contentType: string;
  readonly contentLength: number;
  readonly expiresInSec: number;
}

export interface CreatePresignedGetUrlParams {
  readonly key: string;
  /** Name the browser saves the file under. */
  readonly fileName: string;
  /** Sent as the response type whatever type the uploader stored. */
  readonly contentType: string;
  /** Open in the browser instead of downloading. */
  readonly inline: boolean;
  readonly expiresInSec: number;
  /** When the link's lifetime starts; the same moment gives the same link. Defaults to now. */
  readonly signingDate?: Date;
}

export interface S3Service {
  readonly client: S3Client | null;
  readonly bucket: string;
  readonly cdnBaseUrl: string;
  createPresignedPutUrl(params: CreatePresignedPutUrlParams): Promise<PresignedPutUrlResult>;
  /** Like `createPresignedPutUrl` for documents: the caller checks the type and size. */
  createPresignedFilePutUrl(params: CreatePresignedFilePutUrlParams): Promise<PresignedPutUrlResult>;
  createPresignedGetUrl(params: CreatePresignedGetUrlParams): Promise<string>;
  /** Succeeds when the object is already gone. */
  deleteObject(key: string): Promise<void>;
  headObject(key: string, bucket?: string): Promise<HeadObjectResult>;
  getPublicUrl(key: string): string;
  destroy(): void;
}

declare module 'fastify' {
  interface FastifyInstance {
    s3: S3Service;
  }
}

const ALLOWED_MEDIA_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'video/mp4',
]);

export function validatePresignMediaConstraints(
  contentType: string,
  contentLength?: number,
): string {
  const normalizedMime = contentType.split(';')[0]?.trim().toLowerCase() ?? '';
  if (!normalizedMime) {
    throw new ApiHttpError('UNSUPPORTED_MEDIA_TYPE', 'Content-Type is required for media upload');
  }

  for (const forbidden of MEDIA_LIMITS.FORBIDDEN_MIME_TYPES) {
    if (normalizedMime === forbidden) {
      throw new ApiHttpError('UNSUPPORTED_MEDIA_TYPE', `Media type ${normalizedMime} is forbidden`);
    }
  }

  if (!ALLOWED_MEDIA_MIME_TYPES.has(normalizedMime)) {
    throw new ApiHttpError(
      'UNSUPPORTED_MEDIA_TYPE',
      `Unsupported media Content-Type: ${normalizedMime}`,
    );
  }

  if (contentLength !== undefined) {
    if (!Number.isInteger(contentLength) || contentLength <= 0) {
      throw new ApiHttpError('VALIDATION_ERROR', 'contentLength must be a positive integer', {
        details: [
          {
            field: 'contentLength',
            issue: 'invalid_number',
            message: 'contentLength must be a positive integer',
          },
        ],
      });
    }

    const maxBytes = normalizedMime.startsWith('video/')
      ? MEDIA_LIMITS.MAX_VIDEO_BYTES
      : MEDIA_LIMITS.MAX_IMAGE_BYTES;

    if (contentLength > maxBytes) {
      throw new ApiHttpError(
        'PAYLOAD_TOO_LARGE',
        `Media size ${contentLength} bytes exceeds maximum allowed ${maxBytes} bytes`,
      );
    }
  }

  return normalizedMime;
}

/** `Content-Disposition` for any file name, in any script (RFC 6266, RFC 5987). */
export function contentDisposition(fileName: string, inline: boolean): string {
  const wellFormed = fileName.replace(/[\uD800-\uDFFF]/gu, '_');
  const ascii = wellFormed.replace(/[^\x20-\x7e]|["\\%]/g, '_');
  const encoded = encodeURIComponent(wellFormed).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${inline ? 'inline' : 'attachment'}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

function isS3NotFoundError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) {
    return false;
  }
  const rec = err as Record<string, unknown>;
  if (rec.name === 'NotFound' || rec.name === 'NoSuchKey' || rec.Code === 'NoSuchKey') {
    return true;
  }
  const metadata = rec.$metadata;
  if (typeof metadata === 'object' && metadata !== null) {
    const httpStatus = (metadata as Record<string, unknown>).httpStatusCode;
    if (httpStatus === 404) {
      return true;
    }
  }
  return false;
}

export interface InMemoryS3ObjectMeta {
  readonly contentLength: number;
  readonly contentType: string;
  readonly eTag?: string;
  readonly lastModified?: Date;
}

export interface InMemoryS3Service extends S3Service {
  putFakeObject(key: string, meta: InMemoryS3ObjectMeta): void;
  clear(): void;
}

export function createInMemoryS3Service(options?: {
  readonly bucket?: string;
  readonly cdnBaseUrl?: string;
  readonly endpoint?: string;
}): InMemoryS3Service {
  const bucket = options?.bucket ?? 'sellox-media';
  const cdnBaseUrl = (options?.cdnBaseUrl ?? 'http://localhost:9020/sellox-media').replace(
    /\/+$/,
    '',
  );
  const endpoint = (options?.endpoint ?? 'http://localhost:9020').replace(/\/+$/, '');
  const objects = new Map<string, InMemoryS3ObjectMeta>();

  return {
    client: null,
    bucket,
    cdnBaseUrl,
    putFakeObject(key: string, meta: InMemoryS3ObjectMeta): void {
      objects.set(key.replace(/^\/+/, ''), meta);
    },
    clear(): void {
      objects.clear();
    },
    async createPresignedPutUrl(
      params: CreatePresignedPutUrlParams,
    ): Promise<PresignedPutUrlResult> {
      const normalizedMime = validatePresignMediaConstraints(
        params.contentType,
        params.contentLength,
      );
      const targetBucket = params.bucket ?? bucket;
      const expiresInSec = params.expiresInSec ?? 900;
      const cleanKey = params.key.replace(/^\/+/, '');
      const uploadUrl = `${endpoint}/${targetBucket}/${encodeURI(cleanKey)}?X-Amz-Expires=${expiresInSec}&X-Amz-Signature=mock-sig`;

      return {
        uploadUrl,
        bucket: targetBucket,
        key: cleanKey,
        expiresInSec,
        headers: {
          'Content-Type': normalizedMime,
          ...(params.contentLength !== undefined
            ? { 'Content-Length': String(params.contentLength) }
            : {}),
        },
      };
    },
    async createPresignedFilePutUrl(
      params: CreatePresignedFilePutUrlParams,
    ): Promise<PresignedPutUrlResult> {
      const key = params.key.replace(/^\/+/, '');
      return {
        uploadUrl: `${endpoint}/${bucket}/${encodeURI(key)}?X-Amz-Expires=${params.expiresInSec}&X-Amz-Signature=mock-sig`,
        bucket,
        key,
        expiresInSec: params.expiresInSec,
        headers: { 'Content-Type': params.contentType },
      };
    },
    async createPresignedGetUrl(params: CreatePresignedGetUrlParams): Promise<string> {
      const query = new URLSearchParams({
        'X-Amz-Expires': String(params.expiresInSec),
        'X-Amz-Signature': 'mock-sig',
        'response-content-type': params.contentType,
        'response-content-disposition': contentDisposition(params.fileName, params.inline),
      });
      return `${endpoint}/${bucket}/${encodeURI(params.key.replace(/^\/+/, ''))}?${query}`;
    },
    async deleteObject(key: string): Promise<void> {
      objects.delete(key.replace(/^\/+/, ''));
    },
    async headObject(key: string): Promise<HeadObjectResult> {
      const cleanKey = key.replace(/^\/+/, '');
      const found = objects.get(cleanKey);
      if (!found) {
        return { exists: false };
      }
      return {
        exists: true,
        contentLength: found.contentLength,
        contentType: found.contentType,
        eTag: found.eTag ?? '"mock-etag"',
        lastModified: found.lastModified ?? new Date(),
      };
    },
    getPublicUrl(key: string): string {
      const cleanKey = key.replace(/^\/+/, '');
      return `${cdnBaseUrl}/${cleanKey}`;
    },
    destroy(): void {
      objects.clear();
    },
  };
}

export interface S3PluginOptions {
  readonly s3?: S3Service;
  readonly endpoint: string;
  readonly region: string;
  readonly bucket: string;
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
  readonly forcePathStyle?: boolean;
  readonly cdnBaseUrl: string;
  readonly defaultExpiresInSec?: number;
}

const s3Plugin = fp<S3PluginOptions>(
  async (app: FastifyInstance, opts: S3PluginOptions): Promise<void> => {
    if (opts.s3) {
      app.decorate('s3', opts.s3);
      return;
    }

    const isLocalEndpoint =
      opts.endpoint.includes('localhost') || opts.endpoint.includes('127.0.0.1');
    const forcePathStyle = opts.forcePathStyle ?? isLocalEndpoint;
    const defaultExpiresInSec = opts.defaultExpiresInSec ?? 900;
    const cdnBaseUrl = opts.cdnBaseUrl.replace(/\/+$/, '');

    const s3Client = new S3Client({
      region: opts.region,
      endpoint: opts.endpoint,
      forcePathStyle,
      // Disable empty-body CRC32 pre-calculation on presigned PutObject URLs
      // (`x-amz-checksum-crc32=AAAAAA==`), which causes S3/R2/SeaweedFS to reject
      // non-empty client uploads with HTTP 400 BadDigest / checksum mismatch.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      credentials: {
        accessKeyId: opts.accessKeyId,
        secretAccessKey: opts.secretAccessKey,
      },
    });

    const service: S3Service = {
      client: s3Client,
      bucket: opts.bucket,
      cdnBaseUrl,

      async createPresignedPutUrl(
        params: CreatePresignedPutUrlParams,
      ): Promise<PresignedPutUrlResult> {
        const normalizedMime = validatePresignMediaConstraints(
          params.contentType,
          params.contentLength,
        );
        const targetBucket = params.bucket ?? opts.bucket;
        const expiresInSec = params.expiresInSec ?? defaultExpiresInSec;
        const cleanKey = params.key.replace(/^\/+/, '');

        const command = new PutObjectCommand({
          Bucket: targetBucket,
          Key: cleanKey,
          ContentType: normalizedMime,
          ...(params.contentLength !== undefined ? { ContentLength: params.contentLength } : {}),
          ...(params.metadata !== undefined ? { Metadata: { ...params.metadata } } : {}),
        });

        const uploadUrl = await getSignedUrl(s3Client, command, {
          expiresIn: expiresInSec,
        });

        return {
          uploadUrl,
          bucket: targetBucket,
          key: cleanKey,
          expiresInSec,
          headers: {
            'Content-Type': normalizedMime,
            ...(params.contentLength !== undefined
              ? { 'Content-Length': String(params.contentLength) }
              : {}),
          },
        };
      },

      async createPresignedFilePutUrl(
        params: CreatePresignedFilePutUrlParams,
      ): Promise<PresignedPutUrlResult> {
        const key = params.key.replace(/^\/+/, '');
        const uploadUrl = await getSignedUrl(
          s3Client,
          new PutObjectCommand({
            Bucket: opts.bucket,
            Key: key,
            ContentType: params.contentType,
            ContentLength: params.contentLength,
          }),
          { expiresIn: params.expiresInSec },
        );
        return {
          uploadUrl,
          bucket: opts.bucket,
          key,
          expiresInSec: params.expiresInSec,
          // Browsers set Content-Length themselves and refuse to let a page do it.
          headers: { 'Content-Type': params.contentType },
        };
      },

      async createPresignedGetUrl(params: CreatePresignedGetUrlParams): Promise<string> {
        return getSignedUrl(
          s3Client,
          new GetObjectCommand({
            Bucket: opts.bucket,
            Key: params.key.replace(/^\/+/, ''),
            ResponseContentType: params.contentType,
            ResponseContentDisposition: contentDisposition(params.fileName, params.inline),
          }),
          {
            expiresIn: params.expiresInSec,
            ...(params.signingDate ? { signingDate: params.signingDate } : {}),
          },
        );
      },

      async deleteObject(key: string): Promise<void> {
        await s3Client.send(
          new DeleteObjectCommand({ Bucket: opts.bucket, Key: key.replace(/^\/+/, '') }),
        );
      },

      async headObject(key: string, bucketOverride?: string): Promise<HeadObjectResult> {
        const cleanKey = key.replace(/^\/+/, '');
        try {
          const response = await s3Client.send(
            new HeadObjectCommand({
              Bucket: bucketOverride ?? opts.bucket,
              Key: cleanKey,
            }),
          );
          return {
            exists: true,
            ...(response.ContentLength !== undefined
              ? { contentLength: response.ContentLength }
              : {}),
            ...(response.ContentType !== undefined ? { contentType: response.ContentType } : {}),
            ...(response.ETag !== undefined ? { eTag: response.ETag } : {}),
            ...(response.LastModified !== undefined ? { lastModified: response.LastModified } : {}),
          };
        } catch (err) {
          if (isS3NotFoundError(err)) {
            return { exists: false };
          }
          throw new ApiHttpError('UPSTREAM_UNAVAILABLE', 'Object storage headObject check failed', {
            cause: err,
          });
        }
      },

      getPublicUrl(key: string): string {
        const cleanKey = key.replace(/^\/+/, '');
        return `${cdnBaseUrl}/${cleanKey}`;
      },

      destroy(): void {
        s3Client.destroy();
      },
    };

    app.decorate('s3', service);

    app.addHook('onClose', async () => {
      service.destroy();
    });
  },
  {
    name: 'sellox-s3',
  },
);

export default s3Plugin;
