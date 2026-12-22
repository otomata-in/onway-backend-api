import { MockIntelligenceProvider } from '../mock/MockIntelligenceProvider.js';
import type {
  AssistantTurnInput,
  AssistantTurnOutput,
  ChatRiskAssessmentOutput,
  ClassifyContentInput,
  DraftListingInput,
  EmbedImageInput,
  EmbeddingVector,
  EmbedTextInput,
  IntelligenceHealthStatus,
  IntelligenceProvider,
  ListingDraftOutput,
  ParsedSearchFiltersOutput,
  ParseSearchInput,
  ProhibitedClassificationOutput,
  ScoreChatRiskInput,
} from '../provider.js';
import { CircuitBreaker, type CircuitBreakerOptions } from '../resilience/circuitBreaker.js';
import { draftListingFromPhotos } from './draftProvider.js';
import { embedImage as runEmbedImage, embedText as runEmbedText } from './embedder.js';
import { parseNaturalLanguageSearchWithFallback } from './nlParser.js';
import {
  classifyProhibitedListing,
  scoreChatMessageRisk,
} from './safetyClassifier.js';

/**
 * Live Gemini `IntelligenceProvider` implementation (`P2-INT-02`, `11 §1.3–1.6`).
 *
 * Composes:
 * - `draftListingFromPhotos` (multimodal listing draft + deterministic fallback)
 * - `parseNaturalLanguageSearchWithFallback` (LLM NL parser + `nlPreParser` fallback)
 * - `embedText` / `embedImage` (768-dim L2-normalized vectors + offline fallback)
 * - `classifyProhibitedListing` / `scoreChatMessageRisk` (rules + optional Gemini scoring)
 * - `CircuitBreaker` guard with clean deterministic fallback when OPEN or unconfigured.
 */

export interface GeminiIntelligenceProviderOptions {
  readonly apiKey?: string;
  readonly textModel?: string;
  readonly visionModel?: string;
  readonly embedModel?: string;
  readonly imageEmbedModel?: string;
  readonly endpointBaseUrl?: string;
  readonly draftTimeoutMs?: number;
  readonly nlTimeoutMs?: number;
  readonly embedTimeoutMs?: number;
  readonly safetyTimeoutMs?: number;
  readonly fetchFn?: typeof fetch;
  readonly circuitBreaker?: CircuitBreaker | CircuitBreakerOptions;
}

const DEFAULT_TEXT_MODEL = 'gemini-2.5-flash';
const DEFAULT_VISION_MODEL = 'gemini-2.5-flash';
const DEFAULT_EMBED_MODEL = 'text-embedding-004';
const DEFAULT_IMAGE_EMBED_MODEL = 'multimodalembedding@001';

export class GeminiIntelligenceProvider implements IntelligenceProvider {
  public readonly name = 'gemini' as const;

  private readonly apiKey: string | undefined;
  private readonly textModel: string;
  private readonly visionModel: string;
  private readonly embedModel: string;
  private readonly imageEmbedModel: string;
  private readonly endpointBaseUrl: string | undefined;
  private readonly draftTimeoutMs: number | undefined;
  private readonly nlTimeoutMs: number | undefined;
  private readonly embedTimeoutMs: number | undefined;
  private readonly safetyTimeoutMs: number | undefined;
  private readonly fetchFn: typeof fetch | undefined;
  private readonly circuitBreaker: CircuitBreaker;
  private readonly fallbackMock: MockIntelligenceProvider;

  constructor(options: GeminiIntelligenceProviderOptions = {}) {
    const trimmedKey = options.apiKey?.trim();
    this.apiKey = trimmedKey && trimmedKey.length > 0 ? trimmedKey : undefined;
    this.textModel = options.textModel ?? DEFAULT_TEXT_MODEL;
    this.visionModel = options.visionModel ?? DEFAULT_VISION_MODEL;
    this.embedModel = options.embedModel ?? DEFAULT_EMBED_MODEL;
    this.imageEmbedModel = options.imageEmbedModel ?? DEFAULT_IMAGE_EMBED_MODEL;
    this.endpointBaseUrl = options.endpointBaseUrl;
    this.draftTimeoutMs = options.draftTimeoutMs;
    this.nlTimeoutMs = options.nlTimeoutMs;
    this.embedTimeoutMs = options.embedTimeoutMs;
    this.safetyTimeoutMs = options.safetyTimeoutMs;
    this.fetchFn = options.fetchFn;
    this.circuitBreaker =
      options.circuitBreaker instanceof CircuitBreaker
        ? options.circuitBreaker
        : new CircuitBreaker(options.circuitBreaker);
    this.fallbackMock = new MockIntelligenceProvider({
      textModel: this.textModel,
      embedModel: this.embedModel,
      imageEmbedModel: this.imageEmbedModel,
    });
  }

  public getCircuitBreaker(): CircuitBreaker {
    return this.circuitBreaker;
  }

  private isCircuitOpen(): boolean {
    return this.circuitBreaker.getState() === 'OPEN';
  }

  public async draftListingFromImages(input: DraftListingInput): Promise<ListingDraftOutput> {
    const forceFallback = this.isCircuitOpen() || !this.apiKey;
    const result = await draftListingFromPhotos(input, {
      ...(this.apiKey !== undefined ? { apiKey: this.apiKey } : {}),
      model: this.visionModel,
      ...(this.endpointBaseUrl !== undefined ? { endpointBaseUrl: this.endpointBaseUrl } : {}),
      ...(this.draftTimeoutMs !== undefined ? { timeoutMs: this.draftTimeoutMs } : {}),
      ...(this.fetchFn !== undefined ? { fetchFn: this.fetchFn } : {}),
      forceFallback,
    });

    const { confidenceMap: _cm, source: _src, ...output } = result;
    return output;
  }

  public async parseNaturalLanguageSearch(
    input: ParseSearchInput,
  ): Promise<ParsedSearchFiltersOutput> {
    const allowLlm = input.allowLlmFallback && !this.isCircuitOpen() && Boolean(this.apiKey);
    return parseNaturalLanguageSearchWithFallback(
      { ...input, allowLlmFallback: allowLlm },
      {
        ...(this.apiKey !== undefined ? { apiKey: this.apiKey } : {}),
        model: this.textModel,
        ...(this.endpointBaseUrl !== undefined ? { endpointBaseUrl: this.endpointBaseUrl } : {}),
        ...(this.nlTimeoutMs !== undefined ? { timeoutMs: this.nlTimeoutMs } : {}),
        ...(this.fetchFn !== undefined ? { fetchFn: this.fetchFn } : {}),
      },
    );
  }

  public async embedListingText(input: EmbedTextInput): Promise<EmbeddingVector> {
    const forceOffline = this.isCircuitOpen() || !this.apiKey;
    return runEmbedText(input.text, {
      ...(this.apiKey !== undefined ? { apiKey: this.apiKey } : {}),
      textModel: this.embedModel,
      taskType: input.taskType,
      ...(this.endpointBaseUrl !== undefined ? { endpointBaseUrl: this.endpointBaseUrl } : {}),
      ...(this.embedTimeoutMs !== undefined ? { timeoutMs: this.embedTimeoutMs } : {}),
      ...(this.fetchFn !== undefined ? { fetchFn: this.fetchFn } : {}),
      forceOffline,
    });
  }

  public async embedImage(input: EmbedImageInput): Promise<EmbeddingVector> {
    const forceOffline = this.isCircuitOpen() || !this.apiKey;
    return runEmbedImage(input.image.bytes, input.image.mimeType, {
      ...(this.apiKey !== undefined ? { apiKey: this.apiKey } : {}),
      imageModel: this.imageEmbedModel,
      ...(this.endpointBaseUrl !== undefined ? { endpointBaseUrl: this.endpointBaseUrl } : {}),
      ...(this.embedTimeoutMs !== undefined ? { timeoutMs: this.embedTimeoutMs } : {}),
      ...(this.fetchFn !== undefined ? { fetchFn: this.fetchFn } : {}),
      forceOffline,
    });
  }

  public async classifyProhibitedContent(
    input: ClassifyContentInput,
  ): Promise<ProhibitedClassificationOutput> {
    const forceRulesOnly = this.isCircuitOpen() || !this.apiKey;
    return classifyProhibitedListing(input, {
      ...(this.apiKey !== undefined ? { apiKey: this.apiKey } : {}),
      model: this.textModel,
      ...(this.endpointBaseUrl !== undefined ? { endpointBaseUrl: this.endpointBaseUrl } : {}),
      ...(this.safetyTimeoutMs !== undefined ? { timeoutMs: this.safetyTimeoutMs } : {}),
      ...(this.fetchFn !== undefined ? { fetchFn: this.fetchFn } : {}),
      forceRulesOnly,
    });
  }

  public async scoreChatRisk(input: ScoreChatRiskInput): Promise<ChatRiskAssessmentOutput> {
    const forceRulesOnly = this.isCircuitOpen() || !this.apiKey;
    return scoreChatMessageRisk(input, {
      ...(this.apiKey !== undefined ? { apiKey: this.apiKey } : {}),
      model: this.textModel,
      ...(this.endpointBaseUrl !== undefined ? { endpointBaseUrl: this.endpointBaseUrl } : {}),
      ...(this.safetyTimeoutMs !== undefined ? { timeoutMs: this.safetyTimeoutMs } : {}),
      ...(this.fetchFn !== undefined ? { fetchFn: this.fetchFn } : {}),
      forceRulesOnly,
    });
  }

  public async chatAssistantTurn(input: AssistantTurnInput): Promise<AssistantTurnOutput> {
    return this.fallbackMock.chatAssistantTurn(input);
  }

  public async checkHealth(): Promise<IntelligenceHealthStatus> {
    const circuitState = this.circuitBreaker.getState();
    const lastError = this.circuitBreaker.getLastErrorMessage();
    return {
      provider: 'gemini',
      healthy: circuitState !== 'OPEN',
      circuitState,
      textModel: this.textModel,
      embedModel: this.embedModel,
      latencyMs: 0,
      ...(lastError !== undefined ? { lastError } : {}),
    };
  }
}
