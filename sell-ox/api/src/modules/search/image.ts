import {
  ImageSearchResponseSchema,
  type ImageSearchMatchDto,
  type ImageSearchResponse,
  MAX_IMAGE_SEARCH_RESULTS,
  ModeKeySchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import {
  createIntelligenceProvider,
  type IntelligenceProvider,
} from '@sellox/intelligence';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

export const ALLOWED_IMAGE_SEARCH_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AllowedImageSearchMime = (typeof ALLOWED_IMAGE_SEARCH_MIMES)[number];

const ALLOWED_MIME_SET = new Set<string>(ALLOWED_IMAGE_SEARCH_MIMES);

export const ImageSearchRequestSchema = z.object({
  mimeType: z.string().min(1).max(128),
  imageBase64: z.string().min(1).max(8_000_000),
  queryMediaId: z.string().uuid().optional(),
  modeKey: ModeKeySchema.optional(),
  limit: z.number().int().min(1).max(MAX_IMAGE_SEARCH_RESULTS).default(12),
});
export type ImageSearchRequest = z.infer<typeof ImageSearchRequestSchema>;

export interface ImageSearchRoutesOptions {
  readonly intelligenceProvider?: IntelligenceProvider;
  /** Optional similarity query hook; receives normalized embedding vector and options. */
  readonly findSimilarListings?: (params: {
    readonly embedding: readonly number[];
    readonly limit: number;
    readonly modeKey?: string;
  }) => Promise<readonly ImageSearchMatchDto[]>;
}

/**
 * Normalizes a MIME string (stripping parameters like `;charset=utf-8`) and verifies
 * it is strictly one of `image/jpeg`, `image/png`, or `image/webp`.
 * Throws HTTP `415 UNSUPPORTED_MEDIA_TYPE` for SVG or any non-image MIME type.
 */
export function assertAllowedImageSearchMime(rawMime: string): AllowedImageSearchMime {
  const normalized = rawMime.split(';')[0]?.trim().toLowerCase() ?? '';
  if (!ALLOWED_MIME_SET.has(normalized)) {
    throw new ApiHttpError(
      'UNSUPPORTED_MEDIA_TYPE',
      `Unsupported image MIME type "${normalized || 'unknown'}". Allowed: image/jpeg, image/png, image/webp`,
    );
  }
  return normalized as AllowedImageSearchMime;
}

function decodeBase64Image(raw: string): { bytes: Uint8Array; dataUriMime?: string } {
  const dataUriMatch = /^data:([^;,]+)(?:;[^,]*)?;base64,(.*)$/s.exec(raw.trim());
  if (dataUriMatch) {
    const uriMime = dataUriMatch[1] ?? '';
    const b64 = dataUriMatch[2] ?? '';
    return { bytes: Buffer.from(b64, 'base64'), dataUriMime: uriMime };
  }
  return { bytes: Buffer.from(raw.trim(), 'base64') };
}

function looksLikeSvgPayload(bytes: Uint8Array): boolean {
  const head = Buffer.from(bytes.subarray(0, 256)).toString('utf8').trimStart().toLowerCase();
  return head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'));
}

const searchImageRoutes: FastifyPluginAsync<ImageSearchRoutesOptions> = async (
  app: FastifyInstance,
  opts: ImageSearchRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const provider =
    opts.intelligenceProvider ??
    createIntelligenceProvider({
      NODE_ENV: app.config.NODE_ENV,
      AI_PROVIDER: app.config.AI_PROVIDER,
      GEMINI_API_KEY: app.config.GEMINI_API_KEY,
    });

  // Accept raw image uploads just to reject disallowed MIME types cleanly with 415.
  for (const rawType of ['image/svg+xml', 'text/plain', 'application/octet-stream']) {
    if (!app.hasContentTypeParser(rawType)) {
      app.addContentTypeParser(rawType, { parseAs: 'buffer' }, (_req, body, done) => {
        done(null, body);
      });
    }
  }

  typed.route({
    method: 'POST',
    url: '/v1/search/image',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Search'],
      summary: 'Visual similarity search using an image embedding',
      response: { 200: apiSuccessSchema(ImageSearchResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const startedAt = Date.now();

      const headerContentType = req.headers['content-type'] ?? '';
      const baseHeaderMime = headerContentType.split(';')[0]?.trim().toLowerCase() ?? '';
      if (baseHeaderMime !== 'application/json') {
        assertAllowedImageSearchMime(baseHeaderMime);
        throw new ApiHttpError(
          'UNSUPPORTED_MEDIA_TYPE',
          'Send JSON body with mimeType and imageBase64 for image search',
        );
      }

      const parsed = ImageSearchRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiHttpError('VALIDATION_ERROR', 'Invalid image search request body');
      }

      const body = parsed.data;
      const mimeType = assertAllowedImageSearchMime(body.mimeType);
      const { bytes, dataUriMime } = decodeBase64Image(body.imageBase64);
      if (dataUriMime !== undefined) {
        assertAllowedImageSearchMime(dataUriMime);
      }
      if (bytes.byteLength === 0) {
        throw new ApiHttpError('VALIDATION_ERROR', 'Decoded image bytes cannot be empty');
      }
      if (looksLikeSvgPayload(bytes)) {
        throw new ApiHttpError(
          'UNSUPPORTED_MEDIA_TYPE',
          'SVG payloads are not allowed for visual image search',
        );
      }

      const embedding = await provider.embedImage({
        requestId: req.requestId,
        image: {
          mediaId: body.queryMediaId ?? 'query-image',
          mimeType,
          bytes,
        },
      });

      let matches: readonly ImageSearchMatchDto[] = [];
      if (opts.findSimilarListings) {
        matches = await opts.findSimilarListings({
          embedding: embedding.values,
          limit: body.limit,
          ...(body.modeKey !== undefined ? { modeKey: body.modeKey } : {}),
        });
      }

      const tookMs = Math.max(0, Date.now() - startedAt);
      const data: ImageSearchResponse = {
        queryMediaId: body.queryMediaId ?? null,
        matches: matches.slice(0, body.limit),
        modelVersion: embedding.modelName,
        tookMs,
      };

      return { data, meta: { requestId: req.requestId } };
    },
  });
};

export default searchImageRoutes;
