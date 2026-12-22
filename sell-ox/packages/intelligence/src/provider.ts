import { EMBEDDING_DIM } from '@sellox/config';
import {
  ItemConditionSchema,
  ListingTypeSchema,
  RiskLevelSchema,
  type ItemCondition,
  type Language,
  type ListingType,
  type PriceVerdict,
  type RiskLevel,
  type RiskSignalType,
} from '@sellox/contracts';
import { z } from 'zod';

export type { PriceVerdict };

/**
 * Canonical `IntelligenceProvider` Port & DTOs (`11_INTELLIGENCE_TRUST_SAFETY.md §1.3`).
 */

export interface IntelligenceImageInput {
  readonly mediaId: string;
  readonly mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  /** Raw bytes (preferred for worker-fetched R2 variants) or decoded payload (<= 2 MB/image). */
  readonly bytes: Uint8Array;
  readonly takenInApp?: boolean;
}

export interface CategoryAttributePromptDef {
  readonly key: string;
  readonly type: 'string' | 'int' | 'number' | 'bool' | 'enum' | 'date';
  readonly unit?: string;
  readonly required: boolean;
  readonly values?: readonly string[];
  readonly min?: number;
  readonly max?: number;
}

export interface CategorySchemaPromptContext {
  readonly categoryKey: string;
  readonly modeKey: string;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly allowsSale: boolean;
  readonly allowsRent: boolean;
  readonly allowsGiveaway: boolean;
  readonly requiresCondition: boolean;
  readonly attributes: readonly CategoryAttributePromptDef[];
}

export interface DraftListingInput {
  readonly requestId: string;
  readonly images: readonly IntelligenceImageInput[];
  readonly modeHint?: string;
  readonly voiceTranscript?: string;
  readonly language: Language;
  readonly categoryCatalog: readonly CategorySchemaPromptContext[];
}

export const DRAFT_QUALITY_WARNINGS = [
  'STOCK_PHOTO_SUSPECTED',
  'WATERMARK_DETECTED',
  'BLURRY_OR_DARK',
  'LOW_PHOTO_COUNT',
  'PLATE_OR_PII_VISIBLE',
  'SCREENSHOT_UI_DETECTED',
] as const;

export const DraftQualityWarningSchema = z.enum(DRAFT_QUALITY_WARNINGS);
export type DraftQualityWarning = z.infer<typeof DraftQualityWarningSchema>;

export interface ListingDraftOutput {
  readonly suggestedCategoryKey: string;
  readonly categoryConfidence: number; // 0.0..1.0
  readonly listingType: ListingType;
  readonly title: { readonly en: string; readonly ml: string };
  readonly description: { readonly en: string; readonly ml: string };
  readonly condition: ItemCondition | null; // null mandatory for real_estate.*
  readonly attributes: Record<string, unknown>;
  readonly fieldConfidence: Record<string, number>;
  readonly missingRequiredKeys: string[];
  readonly detectedDefects: string[];
  readonly qualityWarnings: DraftQualityWarning[];
  readonly isStockPhotoSuspected: boolean;
  readonly prohibitedFlag: boolean;
  readonly prohibitedReasonCode?: string;
  readonly tokensUsed: number;
  readonly latencyMs: number;
}

export const ListingDraftOutputSchema = z.object({
  suggestedCategoryKey: z.string(),
  categoryConfidence: z.number().min(0).max(1),
  listingType: ListingTypeSchema,
  title: z.object({ en: z.string().min(1), ml: z.string().min(1) }),
  description: z.object({ en: z.string().min(1), ml: z.string().min(1) }),
  condition: ItemConditionSchema.nullable(),
  attributes: z.record(z.unknown()),
  fieldConfidence: z.record(z.number().min(0).max(1)),
  missingRequiredKeys: z.array(z.string()),
  detectedDefects: z.array(z.string()),
  qualityWarnings: z.array(DraftQualityWarningSchema),
  isStockPhotoSuspected: z.boolean(),
  prohibitedFlag: z.boolean(),
  prohibitedReasonCode: z.string().optional(),
  tokensUsed: z.number().int().min(0),
  latencyMs: z.number().min(0),
});

export interface LocalityDictionaryEntry {
  readonly id: string;
  readonly slug: string;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly aliases: readonly string[];
  readonly district: string;
  readonly lat: number;
  readonly lng: number;
  readonly defaultRadiusM: number;
}

export interface ParseSearchInput {
  readonly requestId: string;
  readonly query: string;
  readonly modeHint?: string;
  readonly languageHint?: Language;
  readonly userLat?: number;
  readonly userLng?: number;
  readonly localities: readonly LocalityDictionaryEntry[];
  readonly categoryCatalog: readonly CategorySchemaPromptContext[];
  readonly allowLlmFallback: boolean;
}

export type ParsedAttributeFilterValue =
  | string
  | number
  | boolean
  | string[]
  | { readonly min?: number; readonly max?: number };

export interface ParsedSearchFiltersOutput {
  readonly modeKey: string;
  readonly categoryKey: string | null;
  readonly listingType: ListingType | null;
  readonly localitySlug: string | null;
  readonly localityLat: number | null;
  readonly localityLng: number | null;
  readonly radiusKm: number | null;
  readonly minPriceInr: number | null;
  readonly maxPriceInr: number | null;
  readonly condition: ItemCondition[] | null;
  readonly attributes: Record<string, ParsedAttributeFilterValue>;
  readonly semanticQuery: string;
  readonly confidence: number;
  readonly parserSource: 'rules_only' | 'rules_and_llm' | 'cache';
  readonly explanations: string[];
  readonly tokensUsed: number;
  readonly latencyMs: number;
}

export const ParsedSearchFiltersOutputSchema = z.object({
  modeKey: z.string().min(1),
  categoryKey: z.string().min(1).nullable(),
  listingType: ListingTypeSchema.nullable(),
  localitySlug: z.string().min(1).nullable(),
  localityLat: z.number().min(-90).max(90).nullable(),
  localityLng: z.number().min(-180).max(180).nullable(),
  radiusKm: z.number().positive().nullable(),
  minPriceInr: z.number().int().min(0).nullable(),
  maxPriceInr: z.number().int().min(0).nullable(),
  condition: z.array(ItemConditionSchema).nullable(),
  attributes: z.record(
    z.union([
      z.string(),
      z.number(),
      z.boolean(),
      z.array(z.string()),
      z.object({ min: z.number().optional(), max: z.number().optional() }),
    ]),
  ),
  semanticQuery: z.string(),
  confidence: z.number().min(0).max(1),
  parserSource: z.enum(['rules_only', 'rules_and_llm', 'cache']),
  explanations: z.array(z.string()),
  tokensUsed: z.number().int().min(0),
  latencyMs: z.number().min(0),
});

export interface EmbedTextInput {
  readonly requestId: string;
  readonly text: string;
  readonly taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY';
}

export interface EmbedImageInput {
  readonly requestId: string;
  readonly image: IntelligenceImageInput;
}

export interface EmbeddingVector {
  readonly modelName: string;
  readonly dimensions: typeof EMBEDDING_DIM;
  readonly values: number[];
  readonly tokensUsed: number;
  readonly latencyMs: number;
}

export interface ClassifyContentInput {
  readonly requestId: string;
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly title: string;
  readonly description: string;
  readonly attributes: Record<string, unknown>;
  readonly images?: readonly IntelligenceImageInput[];
}

export const PROHIBITED_POLICY_CATEGORIES = [
  'NONE',
  'WEAPONS_EXPLOSIVES',
  'NARCOTICS_ALCOHOL_VAPES',
  'PROTECTED_WILDLIFE_FOREST',
  'PRESCRIPTION_MEDICAL',
  'STOLEN_COUNTERFEIT_IDS',
  'COUNTERFEIT_PIRATED',
  'ADULT_EXPLOITATIVE',
  'HAZARDOUS_CHEMICALS',
  'FINANCIAL_SCAM_DISCRIMINATORY',
] as const;

export const ProhibitedPolicyCategorySchema = z.enum(PROHIBITED_POLICY_CATEGORIES);
export type ProhibitedPolicyCategory = z.infer<typeof ProhibitedPolicyCategorySchema>;

export interface ProhibitedClassificationOutput {
  readonly isProhibited: boolean;
  readonly confidence: number;
  readonly policyCategory: ProhibitedPolicyCategory;
  readonly matchedSignals: string[];
  readonly recommendedAction: 'ALLOW' | 'HOLD_PENDING_REVIEW' | 'AUTO_REJECT';
  readonly explanationEn: string;
  readonly explanationMl: string;
  readonly tokensUsed: number;
  readonly latencyMs: number;
}

export const ProhibitedClassificationOutputSchema = z.object({
  isProhibited: z.boolean(),
  confidence: z.number().min(0).max(1),
  policyCategory: ProhibitedPolicyCategorySchema,
  matchedSignals: z.array(z.string()),
  recommendedAction: z.enum(['ALLOW', 'HOLD_PENDING_REVIEW', 'AUTO_REJECT']),
  explanationEn: z.string().min(1),
  explanationMl: z.string().min(1),
  tokensUsed: z.number().int().min(0),
  latencyMs: z.number().min(0),
});

export interface ScoreChatRiskInput {
  readonly requestId: string;
  readonly messageBody: string;
  readonly senderRole: 'BUYER' | 'SELLER';
  readonly listingCategoryKey: string;
  readonly listingPriceInr: number;
  readonly language: Language;
  readonly recentContextBodies?: readonly string[];
}

export type ChatRiskSignalType = Extract<
  RiskSignalType,
  | 'CHAT_ADVANCE_PAYMENT'
  | 'CHAT_PAYMENT_QR'
  | 'CHAT_OFF_PLATFORM_LINK'
  | 'CHAT_OTP_REQUEST'
>;

export const ChatRiskSignalTypeSchema = z.enum([
  'CHAT_ADVANCE_PAYMENT',
  'CHAT_PAYMENT_QR',
  'CHAT_OFF_PLATFORM_LINK',
  'CHAT_OTP_REQUEST',
]);

export interface DetectedChatRiskSignal {
  readonly signalType: ChatRiskSignalType;
  readonly riskLevel: RiskLevel;
  readonly score: number; // 0..100
  readonly rationale: string;
}

export interface ChatRiskAssessmentOutput {
  readonly detectedSignals: DetectedChatRiskSignal[];
  readonly isFalsePositiveSafeContext: boolean;
  readonly tokensUsed: number;
  readonly latencyMs: number;
}

export const ChatRiskAssessmentOutputSchema = z.object({
  detectedSignals: z.array(
    z.object({
      signalType: ChatRiskSignalTypeSchema,
      riskLevel: RiskLevelSchema,
      score: z.number().min(0).max(100),
      rationale: z.string().min(1),
    }),
  ),
  isFalsePositiveSafeContext: z.boolean(),
  tokensUsed: z.number().int().min(0),
  latencyMs: z.number().min(0),
});

export interface AssistantToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly inputJsonSchema: Record<string, unknown>;
}

export interface AssistantToolCall {
  readonly callId: string;
  readonly name: string;
  readonly arguments: Record<string, unknown>;
}

export interface AssistantTurnInput {
  readonly requestId: string;
  readonly language: Language;
  readonly userContext: {
    readonly activeModeKey: string;
    readonly listingId?: string;
    readonly lat?: number;
    readonly lng?: number;
  };
  readonly messages: ReadonlyArray<{
    readonly role: 'user' | 'assistant' | 'tool';
    readonly content: string;
    readonly toolCallId?: string;
    readonly toolName?: string;
  }>;
  readonly tools: readonly AssistantToolDefinition[];
}

export interface AssistantTurnOutput {
  readonly replyText: string;
  readonly toolCalls: AssistantToolCall[];
  readonly finishReason: 'STOP' | 'TOOL_CALLS' | 'MAX_TOKENS' | 'SAFETY';
  readonly tokensUsed: number;
  readonly latencyMs: number;
}

export const AssistantTurnOutputSchema = z.object({
  replyText: z.string(),
  toolCalls: z.array(
    z.object({
      callId: z.string().min(1),
      name: z.string().min(1),
      arguments: z.record(z.unknown()),
    }),
  ),
  finishReason: z.enum(['STOP', 'TOOL_CALLS', 'MAX_TOKENS', 'SAFETY']),
  tokensUsed: z.number().int().min(0),
  latencyMs: z.number().min(0),
});

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface IntelligenceHealthStatus {
  readonly provider: 'gemini' | 'mock';
  readonly healthy: boolean;
  readonly circuitState: CircuitState;
  readonly textModel: string;
  readonly embedModel: string;
  readonly latencyMs: number;
  readonly lastError?: string;
}

export interface IntelligenceProvider {
  readonly name: 'gemini' | 'mock';
  draftListingFromImages(input: DraftListingInput): Promise<ListingDraftOutput>;
  parseNaturalLanguageSearch(input: ParseSearchInput): Promise<ParsedSearchFiltersOutput>;
  embedListingText(input: EmbedTextInput): Promise<EmbeddingVector>;
  embedImage(input: EmbedImageInput): Promise<EmbeddingVector>;
  classifyProhibitedContent(input: ClassifyContentInput): Promise<ProhibitedClassificationOutput>;
  scoreChatRisk(input: ScoreChatRiskInput): Promise<ChatRiskAssessmentOutput>;
  chatAssistantTurn(input: AssistantTurnInput): Promise<AssistantTurnOutput>;
  checkHealth(): Promise<IntelligenceHealthStatus>;
}
