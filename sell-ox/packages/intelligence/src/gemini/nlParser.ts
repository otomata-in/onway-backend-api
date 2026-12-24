import { AiSchemaValidationError, AiTimeoutError, IntelligenceError } from '../errors.js';
import { parseNaturalLanguageQuery } from '../parsers/nlPreParser.js';
import {
  ParsedSearchFiltersOutputSchema,
  type ParsedSearchFiltersOutput,
  type ParseSearchInput,
} from '../provider.js';
import { withTimeout } from '../resilience/retry.js';
import {
  buildNlSearchUserPrompt,
  NL_SEARCH_PARSE_SYSTEM_PROMPT,
} from './prompts.js';
import {
  extractJsonFromModelText,
  GeminiGenerateContentResponseSchema,
  GeminiNlParsePayloadSchema,
} from './schemas.js';

/**
 * LLM-assisted Natural Language Search Parser (`P2-INT-01`, `P2-INT-02`).
 *
 * Always runs the fast deterministic `nlPreParser` first. When `allowLlmFallback`
 * is enabled and an API key is configured, enhances ambiguous queries via Gemini
 * and cleanly falls back to the deterministic rule engine on timeout, HTTP 503,
 * rate limits, or schema mismatch.
 */

export interface GeminiNlParserOptions {
  readonly apiKey?: string;
  readonly model?: string;
  readonly endpointBaseUrl?: string;
  readonly timeoutMs?: number;
  readonly fetchFn?: typeof fetch;
  /** Threshold below which deterministic parses escalate to Gemini (default `0.85`). */
  readonly llmEscalationThreshold?: number;
  /** When true, always attempts LLM when `allowLlmFallback` and `apiKey` are set. */
  readonly forceLlmWhenAllowed?: boolean;
}

const DEFAULT_GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_TEXT_MODEL = 'gemini-2.5-flash';
const DEFAULT_NL_TIMEOUT_MS = 1_800;

function toRulesOnlyOutput(
  preParsed: ReturnType<typeof parseNaturalLanguageQuery>,
  extraExplanation?: string,
): ParsedSearchFiltersOutput {
  const explanations = extraExplanation
    ? [...preParsed.explanations, extraExplanation]
    : [...preParsed.explanations];

  return ParsedSearchFiltersOutputSchema.parse({
    modeKey: preParsed.modeKey,
    categoryKey: preParsed.categoryKey,
    listingType: preParsed.listingType,
    localitySlug: preParsed.localitySlug,
    localityLat: preParsed.localityLat,
    localityLng: preParsed.localityLng,
    radiusKm: preParsed.radiusKm,
    minPriceInr: preParsed.minPriceInr,
    maxPriceInr: preParsed.maxPriceInr,
    condition: preParsed.condition,
    attributes: preParsed.attributes,
    semanticQuery: preParsed.semanticQuery,
    confidence: preParsed.confidence,
    parserSource: 'rules_only',
    explanations,
    tokensUsed: 0,
    latencyMs: preParsed.latencyMs,
  });
}

export async function parseNaturalLanguageSearchWithFallback(
  input: ParseSearchInput,
  options: GeminiNlParserOptions = {},
): Promise<ParsedSearchFiltersOutput> {
  const startedMs = Date.now();
  const preParsed = parseNaturalLanguageQuery(input.query, {
    ...(input.modeHint !== undefined ? { modeHint: input.modeHint } : {}),
    localities: input.localities,
    categoryCatalog: input.categoryCatalog,
    includeBhkAlias: input.categoryCatalog.length === 0,
  });

  const apiKey = options.apiKey?.trim();
  const fetchImpl = options.fetchFn ?? globalThis.fetch;
  const escalationThreshold = options.llmEscalationThreshold ?? 0.85;
  const shouldAttemptLlm =
    input.allowLlmFallback &&
    Boolean(apiKey) &&
    typeof fetchImpl === 'function' &&
    (options.forceLlmWhenAllowed || preParsed.confidence < escalationThreshold);

  if (!shouldAttemptLlm || !apiKey) {
    return toRulesOnlyOutput(preParsed);
  }

  const model = options.model ?? DEFAULT_TEXT_MODEL;
  const baseUrl = (options.endpointBaseUrl ?? DEFAULT_GEMINI_BASE_URL).replace(/\/+$/, '');
  const timeoutMs = options.timeoutMs ?? DEFAULT_NL_TIMEOUT_MS;
  const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const promptText = buildNlSearchUserPrompt({
    query: input.query,
    ...(input.modeHint !== undefined ? { modeHint: input.modeHint } : {}),
    ...(input.languageHint !== undefined
      ? { languageHint: input.languageHint === 'ml' ? 'ml' : 'en' }
      : {}),
    localities: input.localities,
    categoryCatalog: input.categoryCatalog,
  });

  try {
    const response = await withTimeout(
      (signal) =>
        fetchImpl(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: NL_SEARCH_PARSE_SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: promptText }] }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          }),
          signal,
        }),
      timeoutMs,
      'parseNaturalLanguageSearch',
    );

    if (!response.ok) {
      throw new IntelligenceError(
        response.status === 429 ? 'RATE_LIMITED' : 'UPSTREAM_DOWN',
        `Gemini NL parse failed with HTTP ${response.status}`,
        {
          operation: 'parseNaturalLanguageSearch',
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
        { operation: 'parseNaturalLanguageSearch' },
      );
    }

    const candidateText = envelope.data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      throw new AiSchemaValidationError(['Gemini NL response contained no candidate text'], {
        operation: 'parseNaturalLanguageSearch',
      });
    }

    const parsedJson = extractJsonFromModelText(candidateText);
    const payloadResult = GeminiNlParsePayloadSchema.safeParse(parsedJson);
    if (!payloadResult.success) {
      throw new AiSchemaValidationError(
        payloadResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
        { operation: 'parseNaturalLanguageSearch' },
      );
    }

    const llm = payloadResult.data;
    const matchedLocality = llm.localitySlug
      ? input.localities.find((l) => l.slug === llm.localitySlug)
      : undefined;

    const mergedModeKey = llm.modeKey || preParsed.modeKey;
    const output: ParsedSearchFiltersOutput = {
      modeKey: mergedModeKey,
      categoryKey: llm.categoryKey ?? preParsed.categoryKey,
      listingType: llm.listingType ?? preParsed.listingType,
      localitySlug: llm.localitySlug ?? preParsed.localitySlug,
      localityLat:
        matchedLocality?.lat ?? llm.localityLat ?? preParsed.localityLat,
      localityLng:
        matchedLocality?.lng ?? llm.localityLng ?? preParsed.localityLng,
      radiusKm: llm.radiusKm ?? preParsed.radiusKm,
      minPriceInr: llm.minPriceInr ?? preParsed.minPriceInr,
      maxPriceInr: llm.maxPriceInr ?? preParsed.maxPriceInr,
      condition: mergedModeKey === 'real_estate' ? null : (llm.condition ?? preParsed.condition),
      attributes: {
        ...preParsed.attributes,
        ...llm.attributes,
      },
      semanticQuery: llm.semanticQuery || preParsed.semanticQuery,
      confidence: Math.max(preParsed.confidence, llm.confidence),
      parserSource: 'rules_and_llm',
      explanations: [...preParsed.explanations, ...llm.explanations],
      tokensUsed: envelope.data.usageMetadata?.totalTokenCount ?? 0,
      latencyMs: Math.max(0, Date.now() - startedMs),
    };

    return ParsedSearchFiltersOutputSchema.parse(output);
  } catch (err: unknown) {
    if (
      err instanceof AiTimeoutError ||
      (err instanceof Error && (err.name === 'AbortError' || /abort|timeout/i.test(err.message)))
    ) {
      return toRulesOnlyOutput(preParsed, 'LLM timeout; fell back to deterministic rule parser');
    }
    if (err instanceof IntelligenceError && err.statusCode === 503) {
      return toRulesOnlyOutput(preParsed, 'LLM HTTP 503; fell back to deterministic rule parser');
    }
    return toRulesOnlyOutput(preParsed, 'LLM unavailable; fell back to deterministic rule parser');
  }
}
