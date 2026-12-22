import crypto from 'node:crypto';
import type { Logger } from '@sellox/config';
import { EMBEDDING_DIM } from '@sellox/config';
import {
  type ListingEmbedJobPayload,
  ListingEmbedJobPayloadSchema,
} from '@sellox/contracts/core';
import { Prisma } from '@sellox/db';
import {
  type IntelligenceImageInput,
  type IntelligenceProvider,
  l2Norm,
  l2Normalize,
} from '@sellox/intelligence';

const NORM_TOLERANCE = 1e-3;

export interface ListingEmbedMediaItem {
  readonly id: string;
  readonly objectKey: string;
  readonly mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  readonly sortOrder: number;
}

export interface ListingForEmbedRecord {
  readonly id: string;
  readonly status: string;
  readonly deletedAt: Date | null;
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly title: string;
  readonly description: string;
  readonly priceInr: number;
  readonly localityName: string | null;
  readonly condition: string | null;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly existingTextHash: string | null;
  readonly hasExistingImageVec: boolean;
  readonly coverMedia: ListingEmbedMediaItem | null;
}

export interface ListingEmbeddingUpsertParams {
  readonly listingId: string;
  readonly modelName: string;
  readonly textVec: readonly number[] | null;
  readonly imageVec: readonly number[] | null;
  readonly textHash: string;
}

export interface ListingEmbedRepository {
  getListingForEmbed(listingId: string): Promise<ListingForEmbedRecord | null>;
  upsertListingEmbedding(params: ListingEmbeddingUpsertParams): Promise<void>;
}

export interface ListingEmbedDeps {
  readonly repo: ListingEmbedRepository;
  readonly intelligence: Pick<IntelligenceProvider, 'embedListingText' | 'embedImage'>;
  readonly fetchImageBytes?: (objectKey: string) => Promise<Uint8Array | null>;
  readonly logger?: Logger;
  readonly now?: () => Date;
}

export interface ListingEmbedResult {
  readonly listingId: string;
  readonly skipped: boolean;
  readonly reason?: 'LISTING_NOT_FOUND' | 'LISTING_DELETED' | 'UNCHANGED_TEXT_AND_IMAGE';
  readonly textEmbedded: boolean;
  readonly imageEmbedded: boolean;
  readonly textHash: string | null;
  readonly modelName: string | null;
  readonly dimensions: number;
}

/**
 * Formats a validated 768-dim finite float vector into a pgvector literal string
 * (`"[0.123456,-0.234567,...]"`). Throws on dimension mismatch or non-finite values.
 */
export function formatPgVectorLiteral(values: readonly number[], expectedDim: number = EMBEDDING_DIM): string {
  if (values.length !== expectedDim) {
    throw new Error(`EMBEDDING_DIM_MISMATCH: expected ${expectedDim}, got ${values.length}`);
  }
  const parts = new Array<string>(values.length);
  for (let i = 0; i < values.length; i += 1) {
    const val = values[i];
    if (val === undefined || !Number.isFinite(val)) {
      throw new Error(`EMBEDDING_NON_FINITE at index ${i}`);
    }
    parts[i] = Number(val.toFixed(7)).toString();
  }
  return `[${parts.join(',')}]`;
}

/**
 * Ensures an embedding vector has exact dimensionality (`768`) and unit L2 norm (`||v||_2 ≈ 1.0`).
 * Normalizes in place (returning a new array) when norm deviates beyond tolerance.
 */
export function ensureUnitVector768(values: readonly number[]): number[] {
  if (values.length !== EMBEDDING_DIM) {
    throw new Error(`EMBEDDING_DIM_MISMATCH: expected ${EMBEDDING_DIM}, got ${values.length}`);
  }
  const norm = l2Norm(values);
  if (Math.abs(norm - 1.0) <= NORM_TOLERANCE) {
    return [...values];
  }
  return l2Normalize(values, EMBEDDING_DIM);
}

/**
 * Builds canonical embedding text & SHA-256 hash for a listing.
 * Stable key ordering ensures unchanged listings skip redundant Gemini embedding calls.
 */
export function buildListingEmbedTextAndHash(record: ListingForEmbedRecord): {
  readonly text: string;
  readonly textHash: string;
} {
  const attrEntries = Object.entries(record.attributes)
    .filter(([, v]) => v !== null && v !== undefined && `${String(v)}`.trim().length > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`);

  const lines = [
    `Mode: ${record.modeKey}`,
    `Category: ${record.categoryKey}`,
    `Title: ${record.title.trim()}`,
    `Description: ${record.description.trim()}`,
    `PriceINR: ${record.priceInr}`,
    record.condition ? `Condition: ${record.condition}` : null,
    record.localityName ? `Locality: ${record.localityName}` : null,
    attrEntries.length > 0 ? `Attributes: ${attrEntries.join('; ')}` : null,
  ].filter((line): line is string => line !== null);

  const text = lines.join('\n');
  const textHash = crypto.createHash('sha256').update(text, 'utf8').digest('hex');
  return { text, textHash };
}

/**
 * Constructs a strictly parameterized `Prisma.Sql` upsert statement casting vector literals
 * to pgvector `::vector` without string interpolation of user data or vector payloads.
 */
export function buildListingEmbeddingUpsertSql(params: ListingEmbeddingUpsertParams): Prisma.Sql {
  const textVecLiteral = params.textVec ? formatPgVectorLiteral(params.textVec) : null;
  const imageVecLiteral = params.imageVec ? formatPgVectorLiteral(params.imageVec) : null;

  if (textVecLiteral !== null && imageVecLiteral !== null) {
    return Prisma.sql`
      INSERT INTO listing_embeddings (listing_id, model_name, text_vec, image_vec, text_hash, updated_at)
      VALUES (${params.listingId}::uuid, ${params.modelName}, ${textVecLiteral}::vector, ${imageVecLiteral}::vector, ${params.textHash}, now())
      ON CONFLICT (listing_id) DO UPDATE SET
        model_name = EXCLUDED.model_name,
        text_vec = EXCLUDED.text_vec,
        image_vec = EXCLUDED.image_vec,
        text_hash = EXCLUDED.text_hash,
        updated_at = now()
    `;
  }

  if (textVecLiteral !== null) {
    return Prisma.sql`
      INSERT INTO listing_embeddings (listing_id, model_name, text_vec, text_hash, updated_at)
      VALUES (${params.listingId}::uuid, ${params.modelName}, ${textVecLiteral}::vector, ${params.textHash}, now())
      ON CONFLICT (listing_id) DO UPDATE SET
        model_name = EXCLUDED.model_name,
        text_vec = EXCLUDED.text_vec,
        text_hash = EXCLUDED.text_hash,
        updated_at = now()
    `;
  }

  if (imageVecLiteral !== null) {
    return Prisma.sql`
      INSERT INTO listing_embeddings (listing_id, model_name, image_vec, text_hash, updated_at)
      VALUES (${params.listingId}::uuid, ${params.modelName}, ${imageVecLiteral}::vector, ${params.textHash}, now())
      ON CONFLICT (listing_id) DO UPDATE SET
        model_name = EXCLUDED.model_name,
        image_vec = EXCLUDED.image_vec,
        updated_at = now()
    `;
  }

  throw new Error('buildListingEmbeddingUpsertSql requires at least one of textVec or imageVec');
}

export interface PrismaExecuteRawLike {
  $executeRaw(query: Prisma.Sql): Promise<number>;
}

/**
 * Convenience helper to persist `text_vec`/`image_vec` via parameterized `Prisma.sql` (`::vector`).
 */
export async function executeListingEmbeddingUpsert(
  prisma: PrismaExecuteRawLike,
  params: ListingEmbeddingUpsertParams,
): Promise<void> {
  const sql = buildListingEmbeddingUpsertSql(params);
  await prisma.$executeRaw(sql);
}

/**
 * BullMQ processor for `listing.embed` (`P2-WRK-01`, `00 §10`, `04 §5.2`, `11 §4`).
 *
 * - Loads listing + cover media; skips gracefully if missing or soft-deleted.
 * - Computes canonical text & SHA-256 `textHash`; skips re-embedding unchanged text on `UPDATE`.
 * - Calls `@sellox/intelligence` `embedListingText` and (when cover media bytes exist) `embedImage`.
 * - Guarantees 768-dim L2-normalized vectors and writes `text_vec`/`image_vec` via `Prisma.sql` (`::vector`).
 */
export async function processListingEmbedJob(
  rawPayload: ListingEmbedJobPayload,
  deps: ListingEmbedDeps,
): Promise<ListingEmbedResult> {
  const payload = ListingEmbedJobPayloadSchema.parse(rawPayload);
  const listing = await deps.repo.getListingForEmbed(payload.listingId);

  if (!listing) {
    deps.logger?.info(
      { listingId: payload.listingId, triggeredBy: payload.triggeredBy },
      'listing.embed skipped: listing not found',
    );
    return {
      listingId: payload.listingId,
      skipped: true,
      reason: 'LISTING_NOT_FOUND',
      textEmbedded: false,
      imageEmbedded: false,
      textHash: null,
      modelName: null,
      dimensions: EMBEDDING_DIM,
    };
  }

  if (listing.deletedAt !== null || listing.status === 'REMOVED') {
    deps.logger?.info(
      { listingId: listing.id, status: listing.status },
      'listing.embed skipped: listing deleted or removed',
    );
    return {
      listingId: listing.id,
      skipped: true,
      reason: 'LISTING_DELETED',
      textEmbedded: false,
      imageEmbedded: false,
      textHash: null,
      modelName: null,
      dimensions: EMBEDDING_DIM,
    };
  }

  const { text, textHash } = buildListingEmbedTextAndHash(listing);
  const shouldEmbedText =
    payload.triggeredBy === 'BACKFILL' ||
    listing.existingTextHash === null ||
    listing.existingTextHash !== textHash;

  const shouldEmbedImage =
    listing.coverMedia !== null &&
    deps.fetchImageBytes !== undefined &&
    (payload.triggeredBy === 'BACKFILL' || !listing.hasExistingImageVec);

  if (!shouldEmbedText && !shouldEmbedImage) {
    deps.logger?.info(
      { listingId: listing.id, textHash },
      'listing.embed skipped: textHash unchanged and image vector already present',
    );
    return {
      listingId: listing.id,
      skipped: true,
      reason: 'UNCHANGED_TEXT_AND_IMAGE',
      textEmbedded: false,
      imageEmbedded: false,
      textHash,
      modelName: null,
      dimensions: EMBEDDING_DIM,
    };
  }

  let textVec: number[] | null = null;
  let imageVec: number[] | null = null;
  let modelName = 'text-embedding-004';

  if (shouldEmbedText) {
    const textResult = await deps.intelligence.embedListingText({
      requestId: `listing_embed_text:${listing.id}:${payload.triggeredBy}`,
      text,
      taskType: 'RETRIEVAL_DOCUMENT',
    });
    textVec = ensureUnitVector768(textResult.values);
    modelName = textResult.modelName;
  }

  if (shouldEmbedImage && listing.coverMedia && deps.fetchImageBytes) {
    try {
      const bytes = await deps.fetchImageBytes(listing.coverMedia.objectKey);
      if (bytes && bytes.byteLength > 0) {
        const imageInput: IntelligenceImageInput = {
          mediaId: listing.coverMedia.id,
          mimeType: listing.coverMedia.mimeType,
          bytes,
        };
        const imageResult = await deps.intelligence.embedImage({
          requestId: `listing_embed_image:${listing.id}:${listing.coverMedia.id}`,
          image: imageInput,
        });
        imageVec = ensureUnitVector768(imageResult.values);
        if (!textVec) {
          modelName = imageResult.modelName;
        }
      }
    } catch (err) {
      deps.logger?.warn(
        {
          listingId: listing.id,
          mediaId: listing.coverMedia.id,
          errMessage: err instanceof Error ? err.message : String(err),
        },
        'listing.embed image embedding failed; continuing with text vector',
      );
    }
  }

  if (!textVec && !imageVec) {
    return {
      listingId: listing.id,
      skipped: true,
      reason: 'UNCHANGED_TEXT_AND_IMAGE',
      textEmbedded: false,
      imageEmbedded: false,
      textHash,
      modelName: null,
      dimensions: EMBEDDING_DIM,
    };
  }

  await deps.repo.upsertListingEmbedding({
    listingId: listing.id,
    modelName,
    textVec,
    imageVec,
    textHash,
  });

  deps.logger?.info(
    {
      listingId: listing.id,
      triggeredBy: payload.triggeredBy,
      textEmbedded: textVec !== null,
      imageEmbedded: imageVec !== null,
      modelName,
      dimensions: EMBEDDING_DIM,
    },
    'Completed listing.embed job',
  );

  return {
    listingId: listing.id,
    skipped: false,
    textEmbedded: textVec !== null,
    imageEmbedded: imageVec !== null,
    textHash,
    modelName,
    dimensions: EMBEDDING_DIM,
  };
}
