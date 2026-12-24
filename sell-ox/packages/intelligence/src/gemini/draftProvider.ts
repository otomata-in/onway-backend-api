import { AiSchemaValidationError, AiTimeoutError, IntelligenceError } from '../errors.js';
import { selectModeDraftFixture } from '../mock/draftFixtures.js';
import { scanProhibitedContent } from '../parsers/scamPatterns.js';
import {
  ListingDraftOutputSchema,
  type CategorySchemaPromptContext,
  type DraftListingInput,
  type DraftQualityWarning,
  type ListingDraftOutput,
} from '../provider.js';
import { withTimeout } from '../resilience/retry.js';
import {
  buildListingDraftUserPrompt,
  LISTING_DRAFT_SYSTEM_PROMPT,
} from './prompts.js';
import {
  extractJsonFromModelText,
  GeminiGenerateContentResponseSchema,
  GeminiListingDraftPayloadSchema,
} from './schemas.js';

/**
 * Gemini Multimodal Listing Draft Provider (`P2-INT-01`, `P2-INT-02`).
 *
 * Calls the Gemini `generateContent` REST endpoint when `apiKey` is provided and
 * circuit is not open; falls back cleanly to deterministic `draftFixtures` + quality
 * warnings when unconfigured, mocked, timed out, or upstream-unavailable.
 */

export interface DraftProviderOptions {
  readonly apiKey?: string;
  readonly model?: string;
  readonly endpointBaseUrl?: string;
  readonly timeoutMs?: number;
  readonly fetchFn?: typeof fetch;
  /** When true, skips live HTTP calls and returns deterministic mock fixture output. */
  readonly forceFallback?: boolean;
}

export interface ListingDraftWithMeta extends ListingDraftOutput {
  readonly confidenceMap: Record<string, number>;
  readonly source: 'gemini' | 'mock_fallback';
}

const DEFAULT_GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_VISION_MODEL = 'gemini-2.5-flash';
const DEFAULT_DRAFT_TIMEOUT_MS = 12_000;

function groundAttributesAgainstCatalog(
  categoryKey: string,
  rawAttributes: Record<string, unknown>,
  defaultMissing: readonly string[],
  catalog: readonly CategorySchemaPromptContext[],
): { attributes: Record<string, unknown>; missingRequiredKeys: string[] } {
  const schema = catalog.find((c) => c.categoryKey === categoryKey);
  if (!schema) {
    return {
      attributes: { ...rawAttributes },
      missingRequiredKeys: [...defaultMissing],
    };
  }

  const allowedKeys = new Set(schema.attributes.map((a) => a.key));
  const grounded: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(rawAttributes)) {
    if (allowedKeys.has(key)) {
      grounded[key] = val;
    }
  }

  const missingRequiredKeys = schema.attributes
    .filter((attr) => attr.required && grounded[attr.key] === undefined)
    .map((attr) => attr.key);

  return { attributes: grounded, missingRequiredKeys };
}

function buildFallbackDraft(
  input: DraftListingInput,
  startedMs: number,
): ListingDraftWithMeta {
  const combinedHints = [
    input.voiceTranscript ?? '',
    ...input.images.map((img) => img.mediaId),
  ].join(' ');

  const prohibitedScan = scanProhibitedContent(combinedHints);
  if (prohibitedScan.isProhibited || /prohibited_weapon/i.test(combinedHints)) {
    const reasonCode =
      prohibitedScan.policyCategory !== 'NONE'
        ? prohibitedScan.policyCategory
        : 'WEAPONS_EXPLOSIVES';
    const prohibitedDraft = ListingDraftOutputSchema.parse({
      suggestedCategoryKey: '',
      categoryConfidence: 0,
      listingType: 'SALE',
      title: { en: 'Prohibited Item', ml: 'നിരോധിത വസ്തു' },
      description: {
        en: prohibitedScan.isProhibited
          ? prohibitedScan.explanationEn
          : 'Weapons, firearms, ammunition, and explosives are strictly prohibited on Sell-Ox.',
        ml: prohibitedScan.isProhibited
          ? prohibitedScan.explanationMl
          : 'ആയുധങ്ങൾ, തോക്കുകൾ, വെടിമരുന്നുകൾ എന്നിവ Sell-Ox-ൽ കർശനമായി നിരോധിച്ചിരിക്കുന്നു.',
      },
      condition: null,
      attributes: {},
      fieldConfidence: {},
      missingRequiredKeys: [],
      detectedDefects: [],
      qualityWarnings: input.images.length <= 1 ? ['LOW_PHOTO_COUNT'] : [],
      isStockPhotoSuspected: false,
      prohibitedFlag: true,
      prohibitedReasonCode: reasonCode,
      tokensUsed: 0,
      latencyMs: Math.max(0, Date.now() - startedMs),
    });

    return {
      ...prohibitedDraft,
      confidenceMap: {},
      source: 'mock_fallback',
    };
  }

  const fixture = selectModeDraftFixture({
    ...(input.modeHint !== undefined ? { modeHint: input.modeHint } : {}),
    ...(input.voiceTranscript !== undefined ? { voiceTranscript: input.voiceTranscript } : {}),
    mediaIds: input.images.map((img) => img.mediaId),
  });

  const qualityWarnings: DraftQualityWarning[] = [...fixture.qualityWarnings];
  const isStockSuspected = /stock|watermark|catalog/i.test(combinedHints);
  if (isStockSuspected && !qualityWarnings.includes('STOCK_PHOTO_SUSPECTED')) {
    qualityWarnings.push('STOCK_PHOTO_SUSPECTED');
  }
  if (/watermark/i.test(combinedHints) && !qualityWarnings.includes('WATERMARK_DETECTED')) {
    qualityWarnings.push('WATERMARK_DETECTED');
  }
  if (input.images.length <= 1 && !qualityWarnings.includes('LOW_PHOTO_COUNT')) {
    qualityWarnings.push('LOW_PHOTO_COUNT');
  }

  const { attributes, missingRequiredKeys } = groundAttributesAgainstCatalog(
    fixture.suggestedCategoryKey,
    fixture.attributes,
    fixture.defaultMissingRequiredKeys,
    input.categoryCatalog,
  );

  const isRealEstate = fixture.suggestedCategoryKey.startsWith('real_estate.');
  const confidenceMap: Record<string, number> = { ...fixture.confidenceMap };

  const validated = ListingDraftOutputSchema.parse({
    suggestedCategoryKey: fixture.suggestedCategoryKey,
    categoryConfidence: fixture.categoryConfidence,
    listingType: fixture.listingType,
    title: { ...fixture.title },
    description: { ...fixture.description },
    condition: isRealEstate ? null : fixture.condition,
    attributes,
    fieldConfidence: confidenceMap,
    missingRequiredKeys,
    detectedDefects: [...fixture.detectedDefects],
    qualityWarnings,
    isStockPhotoSuspected: isStockSuspected || fixture.isStockPhotoSuspected,
    prohibitedFlag: false,
    tokensUsed: 0,
    latencyMs: Math.max(0, Date.now() - startedMs),
  });

  return {
    ...validated,
    confidenceMap,
    source: 'mock_fallback',
  };
}

function bytesToBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64');
}

/**
 * Generates a structured bilingual listing draft from photos and optional voice transcript.
 * Uses Gemini REST API when `apiKey` is configured, with clean fallback to deterministic
 * fixtures on missing key, timeout, HTTP error, or malformed output.
 */
export async function draftListingFromPhotos(
  input: DraftListingInput,
  options: DraftProviderOptions = {},
): Promise<ListingDraftWithMeta> {
  const startedMs = Date.now();
  const apiKey = options.apiKey?.trim();
  const fetchImpl = options.fetchFn ?? globalThis.fetch;

  if (options.forceFallback || !apiKey || typeof fetchImpl !== 'function') {
    return buildFallbackDraft(input, startedMs);
  }

  const model = options.model ?? DEFAULT_VISION_MODEL;
  const baseUrl = (options.endpointBaseUrl ?? DEFAULT_GEMINI_BASE_URL).replace(/\/+$/, '');
  const timeoutMs = options.timeoutMs ?? DEFAULT_DRAFT_TIMEOUT_MS;
  const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const promptText = buildListingDraftUserPrompt({
    language: input.language === 'ml' ? 'ml' : 'en',
    ...(input.modeHint !== undefined ? { modeHint: input.modeHint } : {}),
    ...(input.voiceTranscript !== undefined ? { voiceTranscript: input.voiceTranscript } : {}),
    imageCount: input.images.length,
    categoryCatalog: input.categoryCatalog,
  });

  const imageParts = input.images.slice(0, 8).map((img) => ({
    inline_data: {
      mime_type: img.mimeType,
      data: bytesToBase64(img.bytes),
    },
  }));

  try {
    const response = await withTimeout(
      (signal) =>
        fetchImpl(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: LISTING_DRAFT_SYSTEM_PROMPT }] },
            contents: [
              {
                role: 'user',
                parts: [{ text: promptText }, ...imageParts],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
          signal,
        }),
      timeoutMs,
      'draftListingFromImages',
    );

    if (!response.ok) {
      throw new IntelligenceError(
        response.status === 429 ? 'RATE_LIMITED' : 'UPSTREAM_DOWN',
        `Gemini draft request failed with HTTP ${response.status}`,
        {
          operation: 'draftListingFromImages',
          statusCode: response.status,
          retryable: response.status === 429 || response.status >= 500,
        },
      );
    }

    const rawJson: unknown = await response.json();
    const envelope = GeminiGenerateContentResponseSchema.safeParse(rawJson);
    if (!envelope.success) {
      throw new AiSchemaValidationError(
        envelope.error.issues.map((i) => i.message),
        { operation: 'draftListingFromImages' },
      );
    }

    const candidateText = envelope.data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      throw new AiSchemaValidationError(['Gemini response contained no candidate text'], {
        operation: 'draftListingFromImages',
      });
    }

    let parsedContent: unknown;
    try {
      parsedContent = extractJsonFromModelText(candidateText);
    } catch (cause) {
      throw new AiSchemaValidationError(['Malformed JSON in Gemini draft response'], {
        operation: 'draftListingFromImages',
        cause,
      });
    }

    const payloadResult = GeminiListingDraftPayloadSchema.safeParse(parsedContent);
    if (!payloadResult.success) {
      throw new AiSchemaValidationError(
        payloadResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
        { operation: 'draftListingFromImages' },
      );
    }

    const payload = payloadResult.data;
    const isRealEstate = payload.suggestedCategoryKey.startsWith('real_estate.');
    const qualityWarnings: DraftQualityWarning[] = [...payload.qualityWarnings];
    if (input.images.length <= 1 && !qualityWarnings.includes('LOW_PHOTO_COUNT')) {
      qualityWarnings.push('LOW_PHOTO_COUNT');
    }

    const { attributes, missingRequiredKeys } = groundAttributesAgainstCatalog(
      payload.suggestedCategoryKey,
      payload.attributes,
      payload.missingRequiredKeys,
      input.categoryCatalog,
    );

    const confidenceMap: Record<string, number> = {
      ...payload.fieldConfidence,
      ...(payload.confidenceMap ?? {}),
    };

    const validated = ListingDraftOutputSchema.parse({
      suggestedCategoryKey: payload.suggestedCategoryKey,
      categoryConfidence: payload.categoryConfidence,
      listingType: payload.listingType,
      title: payload.title,
      description: payload.description,
      condition: isRealEstate ? null : payload.condition,
      attributes,
      fieldConfidence: confidenceMap,
      missingRequiredKeys,
      detectedDefects: payload.detectedDefects,
      qualityWarnings,
      isStockPhotoSuspected: payload.isStockPhotoSuspected,
      prohibitedFlag: payload.prohibitedFlag,
      ...(payload.prohibitedReasonCode !== undefined
        ? { prohibitedReasonCode: payload.prohibitedReasonCode }
        : {}),
      tokensUsed: envelope.data.usageMetadata?.totalTokenCount ?? 0,
      latencyMs: Math.max(0, Date.now() - startedMs),
    });

    return {
      ...validated,
      confidenceMap,
      source: 'gemini',
    };
  } catch (err: unknown) {
    if (
      err instanceof AiTimeoutError ||
      err instanceof AiSchemaValidationError ||
      err instanceof IntelligenceError ||
      err instanceof Error
    ) {
      return buildFallbackDraft(input, startedMs);
    }
    return buildFallbackDraft(input, startedMs);
  }
}
