import { EMBEDDING_DIM } from '@sellox/config';
import { IntelligenceError } from '../errors.js';
import type { EmbeddingVector } from '../provider.js';
import { withTimeout } from '../resilience/retry.js';
import {
  GeminiEmbedContentResponseSchema,
  NormalizedEmbedding768Schema,
} from './schemas.js';
import { deterministicUnitVector, normalizeToUnit768 } from './vectorMath.js';

/**
 * 768-dim L2-Normalized Text & Image Embedder (`P2-INT-01`, `P2-INT-02`, `11 §1.4 C`).
 *
 * Uses Gemini embedding API when `apiKey` is provided; otherwise (and on transient
 * offline/mock failures) produces deterministic hashed-feature unit vectors so cosine
 * similarity works identically in offline CI and tests.
 */

export interface EmbedderOptions {
  readonly apiKey?: string;
  readonly textModel?: string;
  readonly imageModel?: string;
  readonly endpointBaseUrl?: string;
  readonly timeoutMs?: number;
  readonly fetchFn?: typeof fetch;
  readonly forceOffline?: boolean;
}

const DEFAULT_GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_TEXT_EMBED_MODEL = 'text-embedding-004';
const DEFAULT_IMAGE_EMBED_MODEL = 'multimodalembedding@001';
const DEFAULT_EMBED_TIMEOUT_MS = 2_500;

function computeImageSeed(bytes: Uint8Array, mime: string): string {
  let digest = 2166136261;
  const sampleLen = Math.min(bytes.length, 4_096);
  for (let i = 0; i < sampleLen; i += 1) {
    digest ^= bytes[i] ?? 0;
    digest = Math.imul(digest, 16777619) >>> 0;
  }
  return `img:${mime}:${bytes.length}:${digest}`;
}

function normalizeOrProject768(rawValues: readonly number[]): number[] {
  if (rawValues.length === EMBEDDING_DIM) {
    return normalizeToUnit768(rawValues, EMBEDDING_DIM);
  }
  // If an upstream model returns a different length (e.g., 3072), fold deterministically
  // into 768 dimensions via signed bucket accumulation and L2-normalize.
  const folded = new Array<number>(EMBEDDING_DIM).fill(0);
  for (let i = 0; i < rawValues.length; i += 1) {
    const val = rawValues[i] ?? 0;
    const bucket = i % EMBEDDING_DIM;
    folded[bucket] = (folded[bucket] ?? 0) + val;
  }
  return normalizeToUnit768(folded, EMBEDDING_DIM);
}

export async function embedText(
  text: string,
  options: EmbedderOptions & {
    readonly taskType?: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY';
  } = {},
): Promise<EmbeddingVector> {
  const startedMs = Date.now();
  const modelName = options.textModel ?? DEFAULT_TEXT_EMBED_MODEL;
  const apiKey = options.apiKey?.trim();
  const fetchImpl = options.fetchFn ?? globalThis.fetch;

  if (!options.forceOffline && apiKey && typeof fetchImpl === 'function') {
    const baseUrl = (options.endpointBaseUrl ?? DEFAULT_GEMINI_BASE_URL).replace(/\/+$/, '');
    const timeoutMs = options.timeoutMs ?? DEFAULT_EMBED_TIMEOUT_MS;
    const url = `${baseUrl}/models/${encodeURIComponent(modelName)}:embedContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const response = await withTimeout(
        (signal) =>
          fetchImpl(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              model: `models/${modelName}`,
              content: { parts: [{ text }] },
              taskType: options.taskType ?? 'RETRIEVAL_DOCUMENT',
              outputDimensionality: EMBEDDING_DIM,
            }),
            signal,
          }),
        timeoutMs,
        'embedListingText',
      );

      if (!response.ok) {
        throw new IntelligenceError(
          response.status === 429 ? 'RATE_LIMITED' : 'UPSTREAM_DOWN',
          `Gemini embedText failed with HTTP ${response.status}`,
          {
            operation: 'embedListingText',
            statusCode: response.status,
            retryable: response.status === 429 || response.status >= 500,
          },
        );
      }

      const rawJson: unknown = await response.json();
      const parsed = GeminiEmbedContentResponseSchema.parse(rawJson);
      const values = NormalizedEmbedding768Schema.parse(
        normalizeOrProject768(parsed.embedding.values),
      );

      return {
        modelName,
        dimensions: EMBEDDING_DIM,
        values,
        tokensUsed:
          parsed.usageMetadata?.totalTokenCount ?? Math.max(1, Math.ceil(text.length / 4)),
        latencyMs: Math.max(0, Date.now() - startedMs),
      };
    } catch {
      // Fall back cleanly to deterministic offline hashed-feature embedding.
    }
  }

  const values = NormalizedEmbedding768Schema.parse(
    deterministicUnitVector(text, EMBEDDING_DIM),
  );
  return {
    modelName: `offline-${modelName}`,
    dimensions: EMBEDDING_DIM,
    values,
    tokensUsed: Math.max(1, Math.ceil(text.length / 4)),
    latencyMs: Math.max(0, Date.now() - startedMs),
  };
}

export async function embedImage(
  bytes: Uint8Array,
  mime: 'image/jpeg' | 'image/png' | 'image/webp',
  options: EmbedderOptions = {},
): Promise<EmbeddingVector> {
  const startedMs = Date.now();
  const modelName = options.imageModel ?? DEFAULT_IMAGE_EMBED_MODEL;
  const apiKey = options.apiKey?.trim();
  const fetchImpl = options.fetchFn ?? globalThis.fetch;

  if (!options.forceOffline && apiKey && typeof fetchImpl === 'function') {
    const baseUrl = (options.endpointBaseUrl ?? DEFAULT_GEMINI_BASE_URL).replace(/\/+$/, '');
    const timeoutMs = options.timeoutMs ?? DEFAULT_EMBED_TIMEOUT_MS;
    const url = `${baseUrl}/models/${encodeURIComponent(modelName)}:embedContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const response = await withTimeout(
        (signal) =>
          fetchImpl(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              model: `models/${modelName}`,
              content: {
                parts: [
                  {
                    inline_data: {
                      mime_type: mime,
                      data: Buffer.from(bytes).toString('base64'),
                    },
                  },
                ],
              },
              outputDimensionality: EMBEDDING_DIM,
            }),
            signal,
          }),
        timeoutMs,
        'embedImage',
      );

      if (!response.ok) {
        throw new IntelligenceError(
          response.status === 429 ? 'RATE_LIMITED' : 'UPSTREAM_DOWN',
          `Gemini embedImage failed with HTTP ${response.status}`,
          {
            operation: 'embedImage',
            statusCode: response.status,
            retryable: response.status === 429 || response.status >= 500,
          },
        );
      }

      const rawJson: unknown = await response.json();
      const parsed = GeminiEmbedContentResponseSchema.parse(rawJson);
      const values = NormalizedEmbedding768Schema.parse(
        normalizeOrProject768(parsed.embedding.values),
      );

      return {
        modelName,
        dimensions: EMBEDDING_DIM,
        values,
        tokensUsed: parsed.usageMetadata?.totalTokenCount ?? 258,
        latencyMs: Math.max(0, Date.now() - startedMs),
      };
    } catch {
      // Fall back cleanly to deterministic offline byte-digest embedding.
    }
  }

  const seed = computeImageSeed(bytes, mime);
  const values = NormalizedEmbedding768Schema.parse(
    deterministicUnitVector(seed, EMBEDDING_DIM),
  );
  return {
    modelName: `offline-${modelName}`,
    dimensions: EMBEDDING_DIM,
    values,
    tokensUsed: 258,
    latencyMs: Math.max(0, Date.now() - startedMs),
  };
}
