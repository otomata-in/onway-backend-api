import type { Logger } from '@sellox/config';
import {
  type AiJobStatus,
  type AiListingDraftJobPayload,
  AiListingDraftJobPayloadSchema,
  type Language,
  type NotificationPushJobPayload,
  RT_SERVER_EVENTS,
} from '@sellox/contracts/core';
import type {
  CategorySchemaPromptContext,
  IntelligenceImageInput,
  IntelligenceProvider,
  ListingDraftOutput,
} from '@sellox/intelligence';
import type { RealtimeSocketEmitter } from '../lib/socket-emitter.js';

/** Hard retry cap for `ai.listing_draft` calls to `@sellox/intelligence` (`P2-WRK-01`). */
export const MAX_AI_DRAFT_RETRIES = 3 as const;

export interface AiDraftJobRecord {
  readonly id: string;
  readonly userId: string | null;
  readonly status: AiJobStatus;
}

export interface AiDraftMediaRecord {
  readonly id: string;
  readonly objectKey: string;
  readonly mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}

export interface AiDraftStoredOutput {
  readonly suggestedCategoryKey: string;
  readonly categoryConfidence: number;
  readonly listingType: ListingDraftOutput['listingType'];
  readonly title: { readonly en: string; readonly ml: string };
  readonly description: { readonly en: string; readonly ml: string };
  readonly condition: ListingDraftOutput['condition'];
  readonly attributes: Record<string, unknown>;
  readonly fieldConfidence: Record<string, number>;
  readonly confidenceMap: Record<string, number>;
  readonly missingRequiredKeys: string[];
  readonly detectedDefects: string[];
  readonly qualityWarnings: ListingDraftOutput['qualityWarnings'];
  readonly isStockPhotoSuspected: boolean;
  readonly prohibitedFlag: boolean;
  readonly prohibitedReasonCode?: string;
}

export interface AiListingDraftRepository {
  getAiJob(aiJobId: string): Promise<AiDraftJobRecord | null>;
  markAiJobRunning(params: { readonly aiJobId: string; readonly startedAt: Date }): Promise<void>;
  markAiJobSucceeded(params: {
    readonly aiJobId: string;
    readonly outputJson: AiDraftStoredOutput;
    readonly tokensUsed: number;
    readonly latencyMs: number;
    readonly completedAt: Date;
  }): Promise<void>;
  markAiJobFailed(params: {
    readonly aiJobId: string;
    readonly errorText: string;
    readonly latencyMs: number;
    readonly completedAt: Date;
  }): Promise<void>;
  getMediaRecords(mediaIds: readonly string[]): Promise<readonly AiDraftMediaRecord[]>;
  getCategoryCatalog(modeHint?: string): Promise<readonly CategorySchemaPromptContext[]>;
  createNotification?(input: {
    readonly userId: string;
    readonly type: 'SYSTEM';
    readonly title: string;
    readonly body: string;
    readonly deepLink: string;
    readonly dataJson: Record<string, unknown>;
  }): Promise<{ readonly id: string }>;
}

export interface AiListingDraftDeps {
  readonly repo: AiListingDraftRepository;
  readonly intelligence: Pick<IntelligenceProvider, 'draftListingFromImages'>;
  readonly fetchImageBytes: (objectKey: string) => Promise<Uint8Array | null>;
  readonly enqueuePush?: (payload: NotificationPushJobPayload) => Promise<void>;
  readonly socketEmitter?: RealtimeSocketEmitter;
  readonly logger?: Logger;
  readonly now?: () => Date;
  readonly maxRetries?: number;
  readonly retryDelayMs?: number;
}

export interface AiListingDraftResult {
  readonly aiJobId: string;
  readonly skipped: boolean;
  readonly status: AiJobStatus | 'MISSING';
  readonly attempts: number;
  readonly notificationSent: boolean;
  readonly errorText?: string;
}

function defaultNotificationCopy(
  outcome: 'SUCCEEDED' | 'FAILED',
  language: Language,
  suggestedTitle?: string,
): { readonly title: string; readonly body: string } {
  if (outcome === 'SUCCEEDED') {
    if (language === 'ml') {
      return {
        title: 'AI ലിസ്റ്റിംഗ് ഡ്രാഫ്റ്റ് തയ്യാർ',
        body: suggestedTitle
          ? `"${suggestedTitle}" എന്നതിനായുള്ള നിർദ്ദേശങ്ങൾ പരിശോധിക്കാം.`
          : 'നിങ്ങളുടെ ഫോട്ടോകളിൽ നിന്ന് നിർദ്ദേശിച്ച വിവരങ്ങൾ തയ്യാറാണ്.',
      };
    }
    return {
      title: 'AI listing draft ready',
      body: suggestedTitle
        ? `Review the suggested details for "${suggestedTitle}".`
        : 'Your photo-assisted listing draft is ready to review.',
    };
  }

  if (language === 'ml') {
    return {
      title: 'AI ഡ്രാഫ്റ്റ് സൃഷ്ടിക്കാനായില്ല',
      body: 'വിവരങ്ങൾ സ്വയം നൽകി തുടരാം അല്ലെങ്കിൽ വീണ്ടും ശ്രമിക്കാം.',
    };
  }
  return {
    title: 'Could not generate AI draft',
    body: 'Please fill in the listing details manually or try again.',
  };
}

function delay(ms: number): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function sanitizeErrorText(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown AI draft error');
  return raw.slice(0, 500);
}

/**
 * BullMQ processor for `ai.listing_draft` (`P2-WRK-01`, `00 §10`, `04 §5.2`, `11 §2`).
 *
 * - Transitions `AiJob`: `QUEUED -> RUNNING -> SUCCEEDED | FAILED` (canonical Prisma `AiJobStatus`).
 * - Retries `draftListingFromImages` up to `MAX_AI_DRAFT_RETRIES` (`3`).
 * - Stores bilingual `title`/`description`, `qualityWarnings`, and `confidenceMap` in `outputJson`.
 * - Persists optional `Notification` and emits Socket.IO `/rt` `notification:new` to `user:{userId}`.
 */
export async function processAiListingDraftJob(
  rawPayload: AiListingDraftJobPayload,
  deps: AiListingDraftDeps,
): Promise<AiListingDraftResult> {
  const payload = AiListingDraftJobPayloadSchema.parse(rawPayload);
  const now = deps.now ?? (() => new Date());
  const maxAttempts = Math.min(MAX_AI_DRAFT_RETRIES, Math.max(1, deps.maxRetries ?? MAX_AI_DRAFT_RETRIES));
  const retryDelayMs = deps.retryDelayMs ?? 150;

  const jobRecord = await deps.repo.getAiJob(payload.aiJobId);
  if (!jobRecord) {
    deps.logger?.info({ aiJobId: payload.aiJobId }, 'ai.listing_draft skipped: AiJob not found');
    return {
      aiJobId: payload.aiJobId,
      skipped: true,
      status: 'MISSING',
      attempts: 0,
      notificationSent: false,
    };
  }

  if (jobRecord.status === 'SUCCEEDED') {
    deps.logger?.info({ aiJobId: payload.aiJobId }, 'ai.listing_draft skipped: already SUCCEEDED');
    return {
      aiJobId: payload.aiJobId,
      skipped: true,
      status: 'SUCCEEDED',
      attempts: 0,
      notificationSent: false,
    };
  }

  const startedAt = now();
  await deps.repo.markAiJobRunning({ aiJobId: payload.aiJobId, startedAt });

  const mediaRecords = await deps.repo.getMediaRecords(payload.mediaIds);
  const images: IntelligenceImageInput[] = [];
  for (const media of mediaRecords) {
    const bytes = await deps.fetchImageBytes(media.objectKey);
    if (bytes && bytes.byteLength > 0) {
      images.push({
        mediaId: media.id,
        mimeType: media.mimeType,
        bytes,
      });
    }
  }

  const categoryCatalog = await deps.repo.getCategoryCatalog(payload.modeHint);
  const deepLink = `sellox://post/draft/${payload.aiJobId}`;

  if (images.length === 0) {
    const errorText = 'No readable image assets found for AI listing draft';
    const completedAt = now();
    await deps.repo.markAiJobFailed({
      aiJobId: payload.aiJobId,
      errorText,
      latencyMs: Math.max(0, completedAt.getTime() - startedAt.getTime()),
      completedAt,
    });

    const notificationSent = await emitDraftNotification(deps, {
      userId: payload.userId,
      aiJobId: payload.aiJobId,
      outcome: 'FAILED',
      language: payload.language,
      deepLink,
      createdAt: completedAt,
    });

    return {
      aiJobId: payload.aiJobId,
      skipped: false,
      status: 'FAILED',
      attempts: 0,
      notificationSent,
      errorText,
    };
  }

  let attempts = 0;
  let lastError: unknown = null;
  let draftOutput: ListingDraftOutput | null = null;

  while (attempts < maxAttempts) {
    attempts += 1;
    try {
      draftOutput = await deps.intelligence.draftListingFromImages({
        requestId: `ai_draft:${payload.aiJobId}:a${attempts}`,
        images,
        ...(payload.modeHint !== undefined ? { modeHint: payload.modeHint } : {}),
        ...(payload.voiceTranscript !== undefined ? { voiceTranscript: payload.voiceTranscript } : {}),
        language: payload.language,
        categoryCatalog,
      });
      break;
    } catch (err) {
      lastError = err;
      deps.logger?.warn(
        {
          aiJobId: payload.aiJobId,
          attempt: attempts,
          maxAttempts,
          errMessage: sanitizeErrorText(err),
        },
        'ai.listing_draft attempt failed',
      );
      if (attempts < maxAttempts) {
        await delay(retryDelayMs * attempts);
      }
    }
  }

  const completedAt = now();
  const totalLatencyMs = Math.max(0, completedAt.getTime() - startedAt.getTime());

  if (!draftOutput) {
    const errorText = sanitizeErrorText(lastError);
    await deps.repo.markAiJobFailed({
      aiJobId: payload.aiJobId,
      errorText,
      latencyMs: totalLatencyMs,
      completedAt,
    });

    const notificationSent = await emitDraftNotification(deps, {
      userId: payload.userId,
      aiJobId: payload.aiJobId,
      outcome: 'FAILED',
      language: payload.language,
      deepLink,
      createdAt: completedAt,
    });

    return {
      aiJobId: payload.aiJobId,
      skipped: false,
      status: 'FAILED',
      attempts,
      notificationSent,
      errorText,
    };
  }

  const outputJson: AiDraftStoredOutput = {
    suggestedCategoryKey: draftOutput.suggestedCategoryKey,
    categoryConfidence: draftOutput.categoryConfidence,
    listingType: draftOutput.listingType,
    title: draftOutput.title,
    description: draftOutput.description,
    condition: draftOutput.condition,
    attributes: draftOutput.attributes,
    fieldConfidence: draftOutput.fieldConfidence,
    confidenceMap: draftOutput.fieldConfidence,
    missingRequiredKeys: draftOutput.missingRequiredKeys,
    detectedDefects: draftOutput.detectedDefects,
    qualityWarnings: draftOutput.qualityWarnings,
    isStockPhotoSuspected: draftOutput.isStockPhotoSuspected,
    prohibitedFlag: draftOutput.prohibitedFlag,
    ...(draftOutput.prohibitedReasonCode !== undefined
      ? { prohibitedReasonCode: draftOutput.prohibitedReasonCode }
      : {}),
  };

  await deps.repo.markAiJobSucceeded({
    aiJobId: payload.aiJobId,
    outputJson,
    tokensUsed: draftOutput.tokensUsed,
    latencyMs: draftOutput.latencyMs || totalLatencyMs,
    completedAt,
  });

  const localizedTitle = payload.language === 'ml' ? draftOutput.title.ml : draftOutput.title.en;
  const notificationSent = await emitDraftNotification(deps, {
    userId: payload.userId,
    aiJobId: payload.aiJobId,
    outcome: 'SUCCEEDED',
    language: payload.language,
    deepLink,
    suggestedTitle: localizedTitle,
    suggestedTitleEn: draftOutput.title.en,
    suggestedTitleMl: draftOutput.title.ml,
    createdAt: completedAt,
  });

  deps.logger?.info(
    {
      aiJobId: payload.aiJobId,
      userId: payload.userId,
      attempts,
      suggestedCategoryKey: draftOutput.suggestedCategoryKey,
      qualityWarnings: draftOutput.qualityWarnings,
      notificationSent,
    },
    'Completed ai.listing_draft job',
  );

  return {
    aiJobId: payload.aiJobId,
    skipped: false,
    status: 'SUCCEEDED',
    attempts,
    notificationSent,
  };
}

async function emitDraftNotification(
  deps: AiListingDraftDeps,
  params: {
    readonly userId: string;
    readonly aiJobId: string;
    readonly outcome: 'SUCCEEDED' | 'FAILED';
    readonly language: Language;
    readonly deepLink: string;
    readonly suggestedTitle?: string;
    readonly suggestedTitleEn?: string;
    readonly suggestedTitleMl?: string;
    readonly createdAt: Date;
  },
): Promise<boolean> {
  const copy = defaultNotificationCopy(params.outcome, params.language, params.suggestedTitle);
  const copyEn = defaultNotificationCopy(
    params.outcome,
    'en',
    params.suggestedTitleEn ?? params.suggestedTitle,
  );
  const copyMl = defaultNotificationCopy(
    params.outcome,
    'ml',
    params.suggestedTitleMl ?? params.suggestedTitle,
  );
  let notificationId = params.aiJobId;

  if (deps.repo.createNotification) {
    const created = await deps.repo.createNotification({
      userId: params.userId,
      type: 'SYSTEM',
      title: copy.title,
      body: copy.body,
      deepLink: params.deepLink,
      dataJson: {
        aiJobId: params.aiJobId,
        outcome: params.outcome,
      },
    });
    notificationId = created.id;
  }

  let sent = false;

  if (deps.socketEmitter) {
    deps.socketEmitter.emitToUser(params.userId, RT_SERVER_EVENTS.NOTIFICATION_NEW, {
      notification: {
        id: notificationId,
        type: 'SYSTEM',
        title: copy.title,
        body: copy.body,
        deepLink: params.deepLink,
        createdAt: params.createdAt.toISOString(),
      },
    });
    sent = true;
  }

  if (deps.enqueuePush) {
    await deps.enqueuePush({
      notificationId,
      userId: params.userId,
      type: 'SYSTEM',
      templateVars: {
        title: copyEn.title,
        titleMl: copyMl.title,
        body: copyEn.body,
        bodyMl: copyMl.body,
        notificationId,
      },
      deepLink: params.deepLink,
      collapseKey: `ai_draft_${params.aiJobId}`,
      bypassQuietHours: false,
    });
    sent = true;
  }

  return sent;
}
