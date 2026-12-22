import type { AiProvider, MockAiFault } from '@sellox/config';
import { IntelligenceError } from './errors.js';
import { GeminiIntelligenceProvider } from './gemini/GeminiIntelligenceProvider.js';
import { MockIntelligenceProvider } from './mock/MockIntelligenceProvider.js';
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
} from './provider.js';
import {
  CircuitBreaker,
  type CircuitBreakerOptions,
} from './resilience/circuitBreaker.js';

export * from './errors.js';
export * from './provider.js';
export * from './resilience/circuitBreaker.js';
export * from './resilience/retry.js';
export * from './gemini/vectorMath.js';
export * from './gemini/prompts.js';
export * from './gemini/schemas.js';
export * from './gemini/draftProvider.js';
export * from './gemini/nlParser.js';
export * from './gemini/embedder.js';
export * from './gemini/safetyClassifier.js';
export * from './gemini/GeminiIntelligenceProvider.js';
export * from './parsers/manglishLexicon.js';
export * from './parsers/nlPreParser.js';
export * from './parsers/scamPatterns.js';
export * from './parsers/wildlifePolicy.js';
export * from './agents/autoAnswer.js';
export * from './mock/fixtures.js';
export * from './mock/draftFixtures.js';
export * from './mock/MockIntelligenceProvider.js';

/**
 * Configuration accepted by `createIntelligenceProvider`.
 * Compatible directly with `@sellox/config` `AppEnv` / `ApiEnv` / `WorkersEnv` / `McpEnv`.
 */
export interface IntelligenceProviderConfig {
  readonly NODE_ENV?: string;
  readonly AI_PROVIDER?: AiProvider;
  readonly GEMINI_API_KEY?: string;
  readonly GEMINI_TEXT_MODEL?: string;
  readonly GEMINI_VISION_MODEL?: string;
  readonly GEMINI_EMBED_MODEL?: string;
  readonly GEMINI_IMAGE_EMBED_MODEL?: string;
  readonly MOCK_AI_FAULT?: MockAiFault;
  readonly circuitBreaker?: CircuitBreaker | CircuitBreakerOptions;
  /** Overrides the live `GeminiIntelligenceProvider` built from the `GEMINI_*` settings. */
  readonly geminiProvider?: IntelligenceProvider;
}

/**
 * Decorator wrapping any `IntelligenceProvider` in a `CircuitBreaker` (`11 §1.6`),
 * protecting all 7 AI methods and surfacing live `circuitState` via `checkHealth()`.
 */
export class ResilientIntelligenceProvider implements IntelligenceProvider {
  public readonly name: 'gemini' | 'mock';
  public readonly inner: IntelligenceProvider;
  public readonly circuitBreaker: CircuitBreaker;

  constructor(inner: IntelligenceProvider, circuitBreaker?: CircuitBreaker) {
    this.inner = inner;
    this.name = inner.name;
    this.circuitBreaker = circuitBreaker ?? new CircuitBreaker();
  }

  public draftListingFromImages(input: DraftListingInput): Promise<ListingDraftOutput> {
    return this.circuitBreaker.execute(
      () => this.inner.draftListingFromImages(input),
      'draftListingFromImages',
    );
  }

  public parseNaturalLanguageSearch(input: ParseSearchInput): Promise<ParsedSearchFiltersOutput> {
    return this.circuitBreaker.execute(
      () => this.inner.parseNaturalLanguageSearch(input),
      'parseNaturalLanguageSearch',
    );
  }

  public embedListingText(input: EmbedTextInput): Promise<EmbeddingVector> {
    return this.circuitBreaker.execute(
      () => this.inner.embedListingText(input),
      'embedListingText',
    );
  }

  public embedImage(input: EmbedImageInput): Promise<EmbeddingVector> {
    return this.circuitBreaker.execute(() => this.inner.embedImage(input), 'embedImage');
  }

  public classifyProhibitedContent(
    input: ClassifyContentInput,
  ): Promise<ProhibitedClassificationOutput> {
    return this.circuitBreaker.execute(
      () => this.inner.classifyProhibitedContent(input),
      'classifyProhibitedContent',
    );
  }

  public scoreChatRisk(input: ScoreChatRiskInput): Promise<ChatRiskAssessmentOutput> {
    return this.circuitBreaker.execute(
      () => this.inner.scoreChatRisk(input),
      'scoreChatRisk',
    );
  }

  public chatAssistantTurn(input: AssistantTurnInput): Promise<AssistantTurnOutput> {
    return this.circuitBreaker.execute(
      () => this.inner.chatAssistantTurn(input),
      'chatAssistantTurn',
    );
  }

  public async checkHealth(): Promise<IntelligenceHealthStatus> {
    const innerHealth = await this.inner.checkHealth();
    const circuitState = this.circuitBreaker.getState();
    const breakerLastError = this.circuitBreaker.getLastErrorMessage();
    const lastError = breakerLastError ?? innerHealth.lastError;

    return {
      ...innerHealth,
      circuitState,
      healthy: circuitState !== 'OPEN' && innerHealth.healthy,
      ...(lastError !== undefined ? { lastError } : {}),
    };
  }
}

/**
 * Canonical factory creating a `CircuitBreaker`-protected `IntelligenceProvider` (`00 D-15`, `11 §1`).
 *
 * Strictly stateless with zero database or Redis client dependencies.
 */
export function createIntelligenceProvider(
  config: IntelligenceProviderConfig = {},
): ResilientIntelligenceProvider {
  const isProd = config.NODE_ENV === 'production';
  const requestedProvider: AiProvider = config.AI_PROVIDER ?? 'mock';

  if (isProd) {
    if (requestedProvider === 'mock') {
      throw new IntelligenceError(
        'CONFIGURATION_ERROR',
        'AI_PROVIDER="mock" is strictly forbidden when NODE_ENV="production"',
      );
    }
    if (config.MOCK_AI_FAULT !== undefined && config.MOCK_AI_FAULT !== 'none') {
      throw new IntelligenceError(
        'CONFIGURATION_ERROR',
        'MOCK_AI_FAULT is strictly forbidden when NODE_ENV="production"',
      );
    }
    if (!config.GEMINI_API_KEY || config.GEMINI_API_KEY.trim().length === 0) {
      throw new IntelligenceError(
        'CONFIGURATION_ERROR',
        'GEMINI_API_KEY is required in production when AI_PROVIDER="gemini"',
      );
    }
  }

  const breaker =
    config.circuitBreaker instanceof CircuitBreaker
      ? config.circuitBreaker
      : new CircuitBreaker(config.circuitBreaker);

  if (requestedProvider === 'gemini') {
    if (config.geminiProvider !== undefined) {
      return new ResilientIntelligenceProvider(config.geminiProvider, breaker);
    }
    const apiKey = config.GEMINI_API_KEY?.trim();
    if (apiKey) {
      const gemini = new GeminiIntelligenceProvider({
        apiKey,
        circuitBreaker: breaker,
        ...(config.GEMINI_TEXT_MODEL !== undefined ? { textModel: config.GEMINI_TEXT_MODEL } : {}),
        ...(config.GEMINI_VISION_MODEL !== undefined
          ? { visionModel: config.GEMINI_VISION_MODEL }
          : {}),
        ...(config.GEMINI_EMBED_MODEL !== undefined
          ? { embedModel: config.GEMINI_EMBED_MODEL }
          : {}),
        ...(config.GEMINI_IMAGE_EMBED_MODEL !== undefined
          ? { imageEmbedModel: config.GEMINI_IMAGE_EMBED_MODEL }
          : {}),
      });
      return new ResilientIntelligenceProvider(gemini, breaker);
    }
  }

  // `AI_PROVIDER=mock`, or non-prod `gemini` without an API key (production rejects both above):
  const mockProvider = new MockIntelligenceProvider({
    ...(config.MOCK_AI_FAULT !== undefined ? { faultMode: config.MOCK_AI_FAULT } : {}),
    ...(config.GEMINI_TEXT_MODEL !== undefined ? { textModel: config.GEMINI_TEXT_MODEL } : {}),
    ...(config.GEMINI_EMBED_MODEL !== undefined ? { embedModel: config.GEMINI_EMBED_MODEL } : {}),
    ...(config.GEMINI_IMAGE_EMBED_MODEL !== undefined
      ? { imageEmbedModel: config.GEMINI_IMAGE_EMBED_MODEL }
      : {}),
  });

  return new ResilientIntelligenceProvider(mockProvider, breaker);
}
