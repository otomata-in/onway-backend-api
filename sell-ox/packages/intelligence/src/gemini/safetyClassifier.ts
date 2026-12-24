import {
  scanChatScamSignals,
  scanProhibitedContent,
} from '../parsers/scamPatterns.js';
import { screenPetAndWildlifeListing } from '../parsers/wildlifePolicy.js';
import {
  ChatRiskAssessmentOutputSchema,
  ProhibitedClassificationOutputSchema,
  type ChatRiskAssessmentOutput,
  type ClassifyContentInput,
  type DetectedChatRiskSignal,
  type ProhibitedClassificationOutput,
  type ScoreChatRiskInput,
} from '../provider.js';
import { withTimeout } from '../resilience/retry.js';
import {
  buildChatScamUserPrompt,
  buildProhibitedClassifierUserPrompt,
  CHAT_SCAM_CLASSIFIER_SYSTEM_PROMPT,
  PROHIBITED_CLASSIFIER_SYSTEM_PROMPT,
} from './prompts.js';
import {
  extractJsonFromModelText,
  GeminiChatRiskPayloadSchema,
  GeminiGenerateContentResponseSchema,
  GeminiProhibitedClassificationPayloadSchema,
} from './schemas.js';

/**
 * Bilingual (`en` / `ml` / Manglish) Prohibited-Item & Chat Scam Classifier
 * (`P2-INT-01`, `P2-INT-02`, `11 §6–7`).
 *
 * Layers deterministic `scamPatterns` rules (QR/UPI, advance-fee, OTP, external links,
 * mass-message bursts) with optional Gemini LLM scoring when `apiKey` is configured.
 * Rules are never weakened by LLM false negatives: high-severity rule hits always survive.
 */

export interface SafetyClassifierOptions {
  readonly apiKey?: string;
  readonly model?: string;
  readonly endpointBaseUrl?: string;
  readonly timeoutMs?: number;
  readonly fetchFn?: typeof fetch;
  readonly forceRulesOnly?: boolean;
}

const DEFAULT_GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_TEXT_MODEL = 'gemini-2.5-flash';
const DEFAULT_SAFETY_TIMEOUT_MS = 2_000;

const MASS_MESSAGE_SIGNALS: readonly RegExp[] = [
  /\b(kindly\s*whatsapp\s*me|urgent\s*bulk\s*buyer|forwarded\s*many\s*times|send\s*to\s*all\s*contacts|guaranteed\s*profit\s*daily|work\s*from\s*home\s*\d+\s*per\s*day)\b/i,
  /(ദയവായി\s*വാട്സ്ആപ്പ്\s*ചെയ്യൂ|ദിവസവും\s*ലാഭം|എല്ലാ\s*ഗ്രൂപ്പിലും\s*അയക്കൂ)/i,
];

const EXTRA_OTP_PATTERNS: readonly RegExp[] = [
  /\b(?:share|send|tell|give)\s+(?:the\s+|your\s+|me\s+)?[46][-\s]?digit\s*(?:otp|code|pin)\b/i,
];

function detectExtraOtpSignal(text: string): DetectedChatRiskSignal | null {
  if (
    EXTRA_OTP_PATTERNS.some((re) => re.test(text)) &&
    !/\b(?:never|don'?t|do\s*not)\s+(?:share|send|give|tell)\b/i.test(text)
  ) {
    return {
      signalType: 'CHAT_OTP_REQUEST',
      riskLevel: 'HIGH',
      score: 95,
      rationale: 'Solicits a 4/6-digit SMS OTP or verification code.',
    };
  }
  return null;
}

function detectMassMessageSignal(text: string): DetectedChatRiskSignal | null {
  if (MASS_MESSAGE_SIGNALS.some((re) => re.test(text))) {
    return {
      signalType: 'CHAT_OFF_PLATFORM_LINK',
      riskLevel: 'MEDIUM',
      score: 65,
      rationale: 'Exhibits mass-message / broadcast solicitation spam phrasing.',
    };
  }
  return null;
}

export async function classifyProhibitedListing(
  input: ClassifyContentInput,
  options: SafetyClassifierOptions = {},
): Promise<ProhibitedClassificationOutput> {
  const startedMs = Date.now();
  const corpus = [
    input.categoryKey,
    input.title,
    input.description,
    JSON.stringify(input.attributes),
    ...(input.images?.map((img) => img.mediaId) ?? []),
  ].join(' ');

  const baseRuleResult = scanProhibitedContent(corpus);
  const wildlifeResult = screenPetAndWildlifeListing({
    title: input.title,
    description: input.description,
    categoryKey: input.categoryKey,
    modeKey: input.modeKey,
    attributes: input.attributes,
  });
  const ruleResult = baseRuleResult.isProhibited
    ? baseRuleResult
    : wildlifeResult.isBlocked
      ? {
          isProhibited: true,
          policyCategory: wildlifeResult.policyCategory,
          matchedSignals: wildlifeResult.matchedSignals,
          score: wildlifeResult.score,
          riskLevel: wildlifeResult.riskLevel,
          confidence: wildlifeResult.confidence,
          recommendedAction: wildlifeResult.recommendedAction,
          explanationEn: wildlifeResult.explanationEn,
          explanationMl: wildlifeResult.explanationMl,
        }
      : baseRuleResult;
  const apiKey = options.apiKey?.trim();
  const fetchImpl = options.fetchFn ?? globalThis.fetch;

  const shouldCallLlm =
    !options.forceRulesOnly &&
    Boolean(apiKey) &&
    typeof fetchImpl === 'function' &&
    !ruleResult.isProhibited;

  if (!shouldCallLlm || !apiKey) {
    return ProhibitedClassificationOutputSchema.parse({
      isProhibited: ruleResult.isProhibited,
      confidence: ruleResult.confidence,
      policyCategory: ruleResult.policyCategory,
      matchedSignals: ruleResult.matchedSignals,
      recommendedAction: ruleResult.recommendedAction,
      explanationEn: ruleResult.explanationEn,
      explanationMl: ruleResult.explanationMl,
      tokensUsed: 0,
      latencyMs: Math.max(0, Date.now() - startedMs),
    });
  }

  const model = options.model ?? DEFAULT_TEXT_MODEL;
  const baseUrl = (options.endpointBaseUrl ?? DEFAULT_GEMINI_BASE_URL).replace(/\/+$/, '');
  const timeoutMs = options.timeoutMs ?? DEFAULT_SAFETY_TIMEOUT_MS;
  const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const promptText = buildProhibitedClassifierUserPrompt({
    modeKey: input.modeKey,
    categoryKey: input.categoryKey,
    title: input.title,
    description: input.description,
    attributes: input.attributes,
  });

  try {
    const response = await withTimeout(
      (signal) =>
        fetchImpl(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: PROHIBITED_CLASSIFIER_SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: promptText }] }],
            generationConfig: {
              temperature: 0,
              responseMimeType: 'application/json',
            },
          }),
          signal,
        }),
      timeoutMs,
      'classifyProhibitedContent',
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const rawJson: unknown = await response.json();
    const envelope = GeminiGenerateContentResponseSchema.parse(rawJson);
    const text = envelope.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Empty Gemini candidate');
    }

    const llm = GeminiProhibitedClassificationPayloadSchema.parse(
      extractJsonFromModelText(text),
    );

    return ProhibitedClassificationOutputSchema.parse({
      isProhibited: llm.isProhibited,
      confidence: llm.confidence,
      policyCategory: llm.policyCategory,
      matchedSignals: llm.matchedSignals,
      recommendedAction: llm.recommendedAction,
      explanationEn: llm.explanationEn,
      explanationMl: llm.explanationMl,
      tokensUsed: envelope.usageMetadata?.totalTokenCount ?? 0,
      latencyMs: Math.max(0, Date.now() - startedMs),
    });
  } catch {
    return ProhibitedClassificationOutputSchema.parse({
      isProhibited: ruleResult.isProhibited,
      confidence: ruleResult.confidence,
      policyCategory: ruleResult.policyCategory,
      matchedSignals: ruleResult.matchedSignals,
      recommendedAction: ruleResult.recommendedAction,
      explanationEn: ruleResult.explanationEn,
      explanationMl: ruleResult.explanationMl,
      tokensUsed: 0,
      latencyMs: Math.max(0, Date.now() - startedMs),
    });
  }
}

export async function scoreChatMessageRisk(
  input: ScoreChatRiskInput,
  options: SafetyClassifierOptions = {},
): Promise<ChatRiskAssessmentOutput> {
  const startedMs = Date.now();
  const ruleScan = scanChatScamSignals({
    messageBody: input.messageBody,
    listingCategoryKey: input.listingCategoryKey,
    ...(input.recentContextBodies !== undefined
      ? { recentContextBodies: input.recentContextBodies }
      : {}),
  });

  const combinedSignals: DetectedChatRiskSignal[] = [...ruleScan.detectedSignals];
  if (!ruleScan.isFalsePositiveSafeContext) {
    const extraOtp = detectExtraOtpSignal(input.messageBody);
    if (
      extraOtp &&
      !combinedSignals.some((s) => s.signalType === extraOtp.signalType)
    ) {
      combinedSignals.push(extraOtp);
    }
    const massSignal = detectMassMessageSignal(input.messageBody);
    if (
      massSignal &&
      !combinedSignals.some((s) => s.signalType === massSignal.signalType)
    ) {
      combinedSignals.push(massSignal);
    }
  }

  const apiKey = options.apiKey?.trim();
  const fetchImpl = options.fetchFn ?? globalThis.fetch;
  const shouldCallLlm =
    !options.forceRulesOnly &&
    Boolean(apiKey) &&
    typeof fetchImpl === 'function' &&
    combinedSignals.length === 0 &&
    !ruleScan.isFalsePositiveSafeContext;

  if (!shouldCallLlm || !apiKey) {
    return ChatRiskAssessmentOutputSchema.parse({
      detectedSignals: combinedSignals,
      isFalsePositiveSafeContext: ruleScan.isFalsePositiveSafeContext,
      tokensUsed: 0,
      latencyMs: Math.max(0, Date.now() - startedMs),
    });
  }

  const model = options.model ?? DEFAULT_TEXT_MODEL;
  const baseUrl = (options.endpointBaseUrl ?? DEFAULT_GEMINI_BASE_URL).replace(/\/+$/, '');
  const timeoutMs = options.timeoutMs ?? DEFAULT_SAFETY_TIMEOUT_MS;
  const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const promptText = buildChatScamUserPrompt({
    messageBody: input.messageBody,
    senderRole: input.senderRole,
    listingCategoryKey: input.listingCategoryKey,
    listingPriceInr: input.listingPriceInr,
    language: input.language === 'ml' ? 'ml' : 'en',
    ...(input.recentContextBodies !== undefined
      ? { recentContextBodies: input.recentContextBodies }
      : {}),
  });

  try {
    const response = await withTimeout(
      (signal) =>
        fetchImpl(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: CHAT_SCAM_CLASSIFIER_SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: promptText }] }],
            generationConfig: {
              temperature: 0,
              responseMimeType: 'application/json',
            },
          }),
          signal,
        }),
      timeoutMs,
      'scoreChatRisk',
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const rawJson: unknown = await response.json();
    const envelope = GeminiGenerateContentResponseSchema.parse(rawJson);
    const text = envelope.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Empty Gemini candidate');
    }

    const llm = GeminiChatRiskPayloadSchema.parse(extractJsonFromModelText(text));
    const merged: DetectedChatRiskSignal[] = [...combinedSignals];
    for (const sig of llm.detectedSignals) {
      if (!merged.some((existing) => existing.signalType === sig.signalType)) {
        merged.push(sig);
      }
    }

    return ChatRiskAssessmentOutputSchema.parse({
      detectedSignals: merged,
      isFalsePositiveSafeContext: llm.isFalsePositiveSafeContext,
      tokensUsed: envelope.usageMetadata?.totalTokenCount ?? 0,
      latencyMs: Math.max(0, Date.now() - startedMs),
    });
  } catch {
    return ChatRiskAssessmentOutputSchema.parse({
      detectedSignals: combinedSignals,
      isFalsePositiveSafeContext: ruleScan.isFalsePositiveSafeContext,
      tokensUsed: 0,
      latencyMs: Math.max(0, Date.now() - startedMs),
    });
  }
}
