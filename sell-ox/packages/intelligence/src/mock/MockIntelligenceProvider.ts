import { EMBEDDING_DIM, type MockAiFault } from '@sellox/config';
import {
  AiSchemaValidationError,
  AiTimeoutError,
  IntelligenceError,
} from '../errors.js';
import { deterministicUnitVector } from '../gemini/vectorMath.js';
import { parseNaturalLanguageQuery } from '../parsers/nlPreParser.js';
import {
  scanChatScamSignals,
  scanProhibitedContent,
} from '../parsers/scamPatterns.js';
import { screenPetAndWildlifeListing } from '../parsers/wildlifePolicy.js';
import {
  AssistantTurnOutputSchema,
  ChatRiskAssessmentOutputSchema,
  ListingDraftOutputSchema,
  ParsedSearchFiltersOutputSchema,
  ProhibitedClassificationOutputSchema,
  type AssistantTurnInput,
  type AssistantTurnOutput,
  type CategorySchemaPromptContext,
  type ChatRiskAssessmentOutput,
  type ClassifyContentInput,
  type DraftListingInput,
  type DraftQualityWarning,
  type EmbedImageInput,
  type EmbeddingVector,
  type EmbedTextInput,
  type IntelligenceHealthStatus,
  type IntelligenceProvider,
  type ListingDraftOutput,
  type ParsedSearchFiltersOutput,
  type ParseSearchInput,
  type ProhibitedClassificationOutput,
  type ScoreChatRiskInput,
} from '../provider.js';
import {
  PHASE3_DRAFT_FIXTURES,
  type Phase3DraftFixtureKey,
} from './draftFixtures.js';
import {
  KERALA_DRAFT_FIXTURES,
  type DraftFixtureKey,
  type MockDraftTemplate,
} from './fixtures.js';

type AllDraftFixtureKey = DraftFixtureKey | Phase3DraftFixtureKey;

const ALL_DRAFT_FIXTURES: Readonly<Record<AllDraftFixtureKey, MockDraftTemplate>> = Object.freeze({
  ...KERALA_DRAFT_FIXTURES,
  ...PHASE3_DRAFT_FIXTURES,
});

export interface MockIntelligenceProviderOptions {
  /**
   * Optional explicit fault injection override (`none | timeout | http_503 | malformed_json`).
   * When omitted, `MockIntelligenceProvider` reads `process.env.MOCK_AI_FAULT` in non-production.
   */
  readonly faultMode?: MockAiFault | (() => MockAiFault | undefined);
  readonly textModel?: string;
  readonly embedModel?: string;
  readonly imageEmbedModel?: string;
  readonly defaultTimeoutMs?: number;
}

/**
 * Deterministic, zero-network `IntelligenceProvider` for local development, CI, and
 * circuit-breaker fault-injection tests (`11_INTELLIGENCE_TRUST_SAFETY.md §1.5`, `12 §10 #3`).
 */
export class MockIntelligenceProvider implements IntelligenceProvider {
  public readonly name = 'mock' as const;

  private faultOverride: MockAiFault | (() => MockAiFault | undefined) | undefined;
  private readonly textModel: string;
  private readonly embedModel: string;
  private readonly imageEmbedModel: string;
  private readonly defaultTimeoutMs: number;

  constructor(options?: MockIntelligenceProviderOptions) {
    this.faultOverride = options?.faultMode;
    this.textModel = options?.textModel ?? 'mock-gemini-2.5-flash';
    this.embedModel = options?.embedModel ?? 'mock-text-embedding-004';
    this.imageEmbedModel = options?.imageEmbedModel ?? 'mock-multimodalembedding@001';
    this.defaultTimeoutMs = options?.defaultTimeoutMs ?? 1_800;
  }

  public setFaultMode(mode: MockAiFault | undefined): void {
    this.faultOverride = mode;
  }

  public getEffectiveFaultMode(): MockAiFault {
    const resolved =
      typeof this.faultOverride === 'function' ? this.faultOverride() : this.faultOverride;
    if (resolved !== undefined) {
      return resolved;
    }

    if (process.env.NODE_ENV === 'production') {
      return 'none';
    }

    const rawEnv = process.env.MOCK_AI_FAULT?.trim().toLowerCase();
    if (rawEnv === 'timeout' || rawEnv === 'http_503' || rawEnv === 'malformed_json') {
      return rawEnv;
    }
    return 'none';
  }

  private maybeInjectFault(operation: string): void {
    const fault = this.getEffectiveFaultMode();
    if (fault === 'none') {
      return;
    }

    if (fault === 'timeout') {
      throw new AiTimeoutError(this.defaultTimeoutMs, { operation });
    }

    if (fault === 'http_503') {
      throw new IntelligenceError(
        'UPSTREAM_DOWN',
        `[${operation}] Mock AI upstream HTTP 503 Service Unavailable`,
        {
          operation,
          statusCode: 503,
          retryable: true,
        },
      );
    }

    if (fault === 'malformed_json') {
      const brokenPayload = '{"malformed": true, "unterminated": ';
      try {
        JSON.parse(brokenPayload);
      } catch (cause: unknown) {
        throw new AiSchemaValidationError(
          ['Malformed JSON response from upstream model'],
          {
            operation,
            rawOutputPreview: brokenPayload,
            cause,
          },
        );
      }
    }
  }

  private selectDraftFixtureKey(input: DraftListingInput): AllDraftFixtureKey {
    const rawMode = (input.modeHint ?? '').trim().toLowerCase();
    const signalText = [
      rawMode,
      input.voiceTranscript ?? '',
      ...input.images.map((img) => img.mediaId),
    ]
      .join(' ')
      .toLowerCase()
      .replace(/[_-]+/g, ' ');

    if (rawMode === 'fashion') {
      return 'fashion_ethnic_bridal';
    }
    if (rawMode === 'hobbies') {
      return 'hobbies_musical_instruments';
    }
    if (rawMode === 'pets') {
      return 'pets_adoption';
    }
    if (rawMode === 'commercial') {
      return 'commercial_restaurant_kitchen';
    }
    if (rawMode === 'free') {
      return 'free_household';
    }
    if (/\b(apartment|flat|2bhk|3bhk|bhk|rent)\b/.test(signalText)) {
      return 'real_estate_apartment';
    }
    if (rawMode === 'real_estate' || /\b(plot|land|cent|acre)\b/.test(signalText)) {
      return 'real_estate_land';
    }
    if (/\b(laptop|macbook|notebook)\b/.test(signalText)) {
      return 'gadgets_laptop';
    }
    if (rawMode === 'gadgets' || /\b(iphone|phone|mobile|pixel|samsung)\b/.test(signalText)) {
      return 'gadgets_mobile';
    }
    if (rawMode === 'appliances' || /\b(fridge|refrigerator|lg|whirlpool)\b/.test(signalText)) {
      return 'appliances_refrigerator';
    }
    if (rawMode === 'furniture' || /\b(sofa|couch|teak|wood|chair|bed)\b/.test(signalText)) {
      return 'furniture_sofa';
    }
    if (/\b(saree|lehenga|kurta|shirt|jeans|shoes|sneakers|handbag|watch|dress|fashion)\b/.test(signalText)) {
      return 'fashion_ethnic_bridal';
    }
    if (/\b(guitar|piano|violin|books?|novel|treadmill|dumbbell|chess|cricket|hobbies?)\b/.test(signalText)) {
      return 'hobbies_musical_instruments';
    }
    if (/\b(puppy|kitten|dog|cat|aquarium|fish|adoption|pet)\b/.test(signalText)) {
      return 'pets_adoption';
    }
    if (/\b(bakery\s*oven|commercial|machinery|wholesale|pos|generator|lathe|clinic|dental)\b/.test(signalText)) {
      return 'commercial_restaurant_kitchen';
    }
    if (/\b(giveaway|freebie|moving\s*out|free\s+stuff|free)\b/.test(signalText)) {
      return 'free_household';
    }
    return 'motors_scooter';
  }

  private groundAttributesAgainstCatalog(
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

  public async draftListingFromImages(input: DraftListingInput): Promise<ListingDraftOutput> {
    this.maybeInjectFault('draftListingFromImages');

    const combinedHints = [
      input.voiceTranscript ?? '',
      ...input.images.map((img) => img.mediaId),
    ].join(' ');

    // 1. Negative prohibited fixture check via scamPatterns
    const prohibitedScan = scanProhibitedContent(combinedHints);
    if (prohibitedScan.isProhibited || /prohibited_weapon/i.test(combinedHints)) {
      const reasonCode =
        prohibitedScan.policyCategory !== 'NONE'
          ? prohibitedScan.policyCategory
          : 'WEAPONS_EXPLOSIVES';
      const prohibitedDraft: ListingDraftOutput = {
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
        qualityWarnings: [],
        isStockPhotoSuspected: false,
        prohibitedFlag: true,
        prohibitedReasonCode: reasonCode,
        tokensUsed: 120,
        latencyMs: 1,
      };
      return ListingDraftOutputSchema.parse(prohibitedDraft);
    }

    const fixtureKey = this.selectDraftFixtureKey(input);
    const template = ALL_DRAFT_FIXTURES[fixtureKey];
    const isStockSuspected = /stock|watermark|catalog/i.test(combinedHints);
    const qualityWarnings: DraftQualityWarning[] = [...template.qualityWarnings];

    if (isStockSuspected) {
      qualityWarnings.push('STOCK_PHOTO_SUSPECTED', 'WATERMARK_DETECTED');
    }
    if (input.images.length <= 1 && !qualityWarnings.includes('LOW_PHOTO_COUNT')) {
      qualityWarnings.push('LOW_PHOTO_COUNT');
    }

    const { attributes, missingRequiredKeys } = this.groundAttributesAgainstCatalog(
      template.suggestedCategoryKey,
      template.attributes,
      template.defaultMissingRequiredKeys,
      input.categoryCatalog,
    );

    const isRealEstate = template.suggestedCategoryKey.startsWith('real_estate.');
    const draft: ListingDraftOutput = {
      suggestedCategoryKey: template.suggestedCategoryKey,
      categoryConfidence: template.categoryConfidence,
      listingType: template.listingType,
      title: { ...template.title },
      description: { ...template.description },
      condition: isRealEstate ? null : template.condition,
      attributes,
      fieldConfidence: { ...template.fieldConfidence },
      missingRequiredKeys,
      detectedDefects: [...template.detectedDefects],
      qualityWarnings,
      isStockPhotoSuspected: isStockSuspected || template.isStockPhotoSuspected,
      prohibitedFlag: false,
      tokensUsed: 320,
      latencyMs: 2,
    };

    return ListingDraftOutputSchema.parse(draft);
  }

  public async parseNaturalLanguageSearch(
    input: ParseSearchInput,
  ): Promise<ParsedSearchFiltersOutput> {
    this.maybeInjectFault('parseNaturalLanguageSearch');

    const preParsed = parseNaturalLanguageQuery(input.query, {
      ...(input.modeHint !== undefined ? { modeHint: input.modeHint } : {}),
      localities: input.localities,
      categoryCatalog: input.categoryCatalog,
      includeBhkAlias: input.categoryCatalog.length === 0,
    });

    const output: ParsedSearchFiltersOutput = {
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
      parserSource: input.allowLlmFallback ? 'rules_and_llm' : 'rules_only',
      explanations: preParsed.explanations,
      tokensUsed: input.allowLlmFallback ? 95 : 0,
      latencyMs: preParsed.latencyMs,
    };

    return ParsedSearchFiltersOutputSchema.parse(output);
  }

  public async embedListingText(input: EmbedTextInput): Promise<EmbeddingVector> {
    this.maybeInjectFault('embedListingText');

    const values = deterministicUnitVector(input.text, EMBEDDING_DIM);
    return {
      modelName: this.embedModel,
      dimensions: EMBEDDING_DIM,
      values,
      tokensUsed: Math.max(1, Math.ceil(input.text.length / 4)),
      latencyMs: 1,
    };
  }

  public async embedImage(input: EmbedImageInput): Promise<EmbeddingVector> {
    this.maybeInjectFault('embedImage');

    let byteDigestAcc = 2166136261;
    const sampleLen = Math.min(input.image.bytes.length, 2_048);
    for (let i = 0; i < sampleLen; i++) {
      byteDigestAcc ^= input.image.bytes[i] ?? 0;
      byteDigestAcc = Math.imul(byteDigestAcc, 16777619) >>> 0;
    }

    const seed = `img:${input.image.mimeType}:${input.image.mediaId}:${input.image.bytes.length}:${byteDigestAcc}`;
    const values = deterministicUnitVector(seed, EMBEDDING_DIM);

    return {
      modelName: this.imageEmbedModel,
      dimensions: EMBEDDING_DIM,
      values,
      tokensUsed: 258,
      latencyMs: 1,
    };
  }

  public async classifyProhibitedContent(
    input: ClassifyContentInput,
  ): Promise<ProhibitedClassificationOutput> {
    this.maybeInjectFault('classifyProhibitedContent');

    const corpus = [
      input.categoryKey,
      input.title,
      input.description,
      JSON.stringify(input.attributes),
      ...(input.images?.map((img) => img.mediaId) ?? []),
    ].join(' ');

    const baseScanResult = scanProhibitedContent(corpus);
    const wildlifeScan = screenPetAndWildlifeListing({
      title: input.title,
      description: input.description,
      categoryKey: input.categoryKey,
      modeKey: input.modeKey,
      attributes: input.attributes,
    });
    const scanResult = baseScanResult.isProhibited
      ? baseScanResult
      : wildlifeScan.isBlocked
        ? wildlifeScan
        : baseScanResult;
    const output: ProhibitedClassificationOutput = {
      isProhibited: scanResult.isProhibited,
      confidence: scanResult.confidence,
      policyCategory: scanResult.policyCategory,
      matchedSignals: scanResult.matchedSignals,
      recommendedAction: scanResult.recommendedAction,
      explanationEn: scanResult.explanationEn,
      explanationMl: scanResult.explanationMl,
      tokensUsed: scanResult.isProhibited ? 64 : 48,
      latencyMs: 1,
    };

    return ProhibitedClassificationOutputSchema.parse(output);
  }

  public async scoreChatRisk(input: ScoreChatRiskInput): Promise<ChatRiskAssessmentOutput> {
    this.maybeInjectFault('scoreChatRisk');

    const scanResult = scanChatScamSignals({
      messageBody: input.messageBody,
      listingCategoryKey: input.listingCategoryKey,
      ...(input.recentContextBodies !== undefined
        ? { recentContextBodies: input.recentContextBodies }
        : {}),
    });

    const output: ChatRiskAssessmentOutput = {
      detectedSignals: scanResult.detectedSignals,
      isFalsePositiveSafeContext: scanResult.isFalsePositiveSafeContext,
      tokensUsed: 40,
      latencyMs: 1,
    };
    return ChatRiskAssessmentOutputSchema.parse(output);
  }

  public async chatAssistantTurn(input: AssistantTurnInput): Promise<AssistantTurnOutput> {
    this.maybeInjectFault('chatAssistantTurn');

    const lastMessage = input.messages[input.messages.length - 1];
    const searchTool = input.tools.find(
      (t) => t.name === 'search_listings' || t.name === 'search_listings_nl',
    );

    if (
      lastMessage?.role === 'user' &&
      searchTool !== undefined &&
      /\b(find|search|show|looking\s+for|തിരയുക|കാണിക്കുക)\b/i.test(lastMessage.content)
    ) {
      const toolOutput: AssistantTurnOutput = {
        replyText: '',
        toolCalls: [
          {
            callId: `call_${input.requestId}_1`,
            name: searchTool.name,
            arguments: {
              query: lastMessage.content,
              modeKey: input.userContext.activeModeKey,
            },
          },
        ],
        finishReason: 'TOOL_CALLS',
        tokensUsed: 110,
        latencyMs: 1,
      };
      return AssistantTurnOutputSchema.parse(toolOutput);
    }

    const replyText =
      input.language === 'ml'
        ? 'Sell-Ox അസിസ്റ്റന്റ് തയ്യാറാണ്. തിരുവനന്തപുരത്തും കൊച്ചിയിലുമുള്ള ലിസ്റ്റിംഗുകൾ കണ്ടെത്താൻ ഞാൻ സഹായിക്കാം.'
        : 'Sell-Ox Assistant is ready. I can help you search listings, compare fair prices, or draft an item near you.';

    const stopOutput: AssistantTurnOutput = {
      replyText,
      toolCalls: [],
      finishReason: 'STOP',
      tokensUsed: 75,
      latencyMs: 1,
    };
    return AssistantTurnOutputSchema.parse(stopOutput);
  }

  public async checkHealth(): Promise<IntelligenceHealthStatus> {
    const fault = this.getEffectiveFaultMode();
    const healthy = fault === 'none';
    return {
      provider: 'mock',
      healthy,
      circuitState: 'CLOSED',
      textModel: this.textModel,
      embedModel: this.embedModel,
      latencyMs: 0,
      ...(!healthy ? { lastError: `Active MOCK_AI_FAULT=${fault}` } : {}),
    };
  }
}
