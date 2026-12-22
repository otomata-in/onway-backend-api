import { EMBEDDING_DIM } from '@sellox/config';
import {
  ItemConditionSchema,
  ListingTypeSchema,
  RiskLevelSchema,
} from '@sellox/contracts';
import { z } from 'zod';
import {
  ChatRiskSignalTypeSchema,
  DraftQualityWarningSchema,
  ProhibitedPolicyCategorySchema,
} from '../provider.js';

/**
 * Strict Zod validation schemas for Gemini structured JSON outputs
 * (`P2-INT-01`, `11_INTELLIGENCE_TRUST_SAFETY.md §1.4 B`).
 */

export const BilingualTextSchema = z.object({
  en: z.string().min(1),
  ml: z.string().min(1),
});

export const GeminiListingDraftPayloadSchema = z.object({
  suggestedCategoryKey: z.string(),
  categoryConfidence: z.number().min(0).max(1),
  listingType: ListingTypeSchema,
  title: BilingualTextSchema,
  description: BilingualTextSchema,
  condition: ItemConditionSchema.nullable(),
  attributes: z.record(z.unknown()).default({}),
  fieldConfidence: z.record(z.number().min(0).max(1)).default({}),
  confidenceMap: z.record(z.number().min(0).max(1)).optional(),
  missingRequiredKeys: z.array(z.string()).default([]),
  detectedDefects: z.array(z.string()).default([]),
  qualityWarnings: z.array(DraftQualityWarningSchema).default([]),
  isStockPhotoSuspected: z.boolean().default(false),
  prohibitedFlag: z.boolean().default(false),
  prohibitedReasonCode: z.string().optional(),
});
export type GeminiListingDraftPayload = z.infer<typeof GeminiListingDraftPayloadSchema>;

export const GeminiNlAttributeValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.array(z.string()),
  z.object({
    min: z.number().optional(),
    max: z.number().optional(),
  }),
]);

export const GeminiNlParsePayloadSchema = z.object({
  modeKey: z.string().min(1),
  categoryKey: z.string().min(1).nullable(),
  listingType: ListingTypeSchema.nullable(),
  localitySlug: z.string().min(1).nullable(),
  localityLat: z.number().min(-90).max(90).nullable().optional(),
  localityLng: z.number().min(-180).max(180).nullable().optional(),
  radiusKm: z.number().positive().nullable(),
  minPriceInr: z.number().int().min(0).nullable(),
  maxPriceInr: z.number().int().min(0).nullable(),
  condition: z.array(ItemConditionSchema).nullable(),
  attributes: z.record(GeminiNlAttributeValueSchema).default({}),
  semanticQuery: z.string().default(''),
  confidence: z.number().min(0).max(1),
  explanations: z.array(z.string()).default([]),
});
export type GeminiNlParsePayload = z.infer<typeof GeminiNlParsePayloadSchema>;

export const GeminiProhibitedClassificationPayloadSchema = z.object({
  isProhibited: z.boolean(),
  confidence: z.number().min(0).max(1),
  policyCategory: ProhibitedPolicyCategorySchema,
  matchedSignals: z.array(z.string()).default([]),
  recommendedAction: z.enum(['ALLOW', 'HOLD_PENDING_REVIEW', 'AUTO_REJECT']),
  explanationEn: z.string().min(1),
  explanationMl: z.string().min(1),
});
export type GeminiProhibitedClassificationPayload = z.infer<
  typeof GeminiProhibitedClassificationPayloadSchema
>;

export const GeminiChatRiskPayloadSchema = z.object({
  detectedSignals: z
    .array(
      z.object({
        signalType: ChatRiskSignalTypeSchema,
        riskLevel: RiskLevelSchema,
        score: z.number().min(0).max(100),
        rationale: z.string().min(1),
      }),
    )
    .default([]),
  isFalsePositiveSafeContext: z.boolean().default(false),
});
export type GeminiChatRiskPayload = z.infer<typeof GeminiChatRiskPayloadSchema>;

export const NormalizedEmbedding768Schema = z
  .array(z.number().finite())
  .length(EMBEDDING_DIM)
  .superRefine((values, ctx) => {
    let sumSq = 0;
    for (let i = 0; i < values.length; i += 1) {
      const v = values[i] ?? 0;
      sumSq += v * v;
    }
    const norm = Math.sqrt(sumSq);
    if (Math.abs(norm - 1.0) > 1e-4) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Embedding vector must be L2-normalized (got norm=${norm.toFixed(6)})`,
      });
    }
  });
export type NormalizedEmbedding768 = z.infer<typeof NormalizedEmbedding768Schema>;

export const GeminiGenerateContentResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z
          .object({
            parts: z
              .array(
                z.object({
                  text: z.string().optional(),
                  functionCall: z
                    .object({
                      name: z.string(),
                      args: z.record(z.unknown()).optional(),
                    })
                    .optional(),
                }),
              )
              .optional(),
          })
          .optional(),
        finishReason: z.string().optional(),
      }),
    )
    .optional(),
  usageMetadata: z
    .object({
      totalTokenCount: z.number().int().min(0).optional(),
      promptTokenCount: z.number().int().min(0).optional(),
      candidatesTokenCount: z.number().int().min(0).optional(),
    })
    .optional(),
});

export const GeminiEmbedContentResponseSchema = z.object({
  embedding: z.object({
    values: z.array(z.number().finite()).min(1),
  }),
  usageMetadata: z
    .object({
      totalTokenCount: z.number().int().min(0).optional(),
    })
    .optional(),
});

/**
 * Strips optional markdown ```json fences and parses JSON safely.
 */
export function extractJsonFromModelText(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fencedMatch?.[1] ? fencedMatch[1].trim() : trimmed;
  return JSON.parse(candidate);
}
