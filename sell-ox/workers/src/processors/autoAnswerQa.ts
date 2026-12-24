import type { Logger } from '@sellox/config';
import {
  type ItemCondition,
  type Language,
  type ListingType,
  type NotificationPushJobPayload,
  NotificationPushJobPayloadSchema,
  RT_SERVER_EVENTS,
} from '@sellox/contracts/core';
import {
  AUTO_ANSWER_ATTRIBUTION,
  type AutoAnswerReason,
  type AutoAnswerSellerQuestionInput,
  type AutoAnswerSellerQuestionOutput,
  evaluateAutoAnswerSellerQuestion,
} from '@sellox/intelligence';
import { z } from 'zod';
import type { RealtimeSocketEmitter } from '../lib/socket-emitter.js';

export const AUTO_ANSWER_QA_QUEUE_NAME = 'qa.auto_answer' as const;

export const AutoAnswerQaJobPayloadSchema = z.object({
  questionId: z.string().uuid(),
  listingId: z.string().uuid(),
  askerId: z.string().uuid().optional(),
});

export type AutoAnswerQaJobPayload = z.infer<typeof AutoAnswerQaJobPayloadSchema>;

export type QaQuestionStatus = 'OPEN' | 'ANSWERED' | 'HIDDEN';
export type QaDomainNotificationType = 'QUESTION_ANSWERED' | 'QUESTION_RECEIVED';

export interface AutoAnswerQaQuestionContext {
  readonly questionId: string;
  readonly listingId: string;
  readonly listingTitle: string;
  readonly sellerId: string;
  readonly sellerLanguage?: Language | null;
  readonly autoAnswerQaEnabled: boolean;
  readonly askerId: string;
  readonly askerDisplayName?: string | null;
  readonly askerLanguage?: Language | null;
  readonly question: string;
  readonly questionLanguage?: Language;
  readonly existingAnswer?: string | null;
  readonly isHidden?: boolean;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly condition?: ItemCondition | null;
  readonly localityName?: string | null;
  readonly localityNameMl?: string | null;
  readonly listingType?: ListingType | null;
  readonly categoryKey?: string;
  readonly modeKey?: string;
}

export interface PersistAutoAnswerInput {
  readonly questionId: string;
  readonly listingId: string;
  readonly answerText: string;
  readonly attributedAnswer: string;
  readonly attributionLabel: string;
  readonly isAutoAnswered: true;
  readonly isAnsweredByAi: true;
  readonly language: Language;
  readonly groundedFields: readonly string[];
  readonly confidence: number;
  readonly answeredAt: Date;
}

export interface CreateQaNotificationInput {
  readonly userId: string;
  /** Semantic Q&A notification event (`QUESTION_ANSWERED` | `QUESTION_RECEIVED`). */
  readonly type: QaDomainNotificationType;
  /** Underlying 18-enum DB `NotificationType` (`SYSTEM`). */
  readonly dbNotificationType: 'SYSTEM';
  readonly language: Language;
  readonly title: string;
  readonly body: string;
  readonly titleEn: string;
  readonly titleMl: string;
  readonly bodyEn: string;
  readonly bodyMl: string;
  readonly deepLink: string;
  readonly dedupKey: string;
  readonly dataJson: Record<string, unknown>;
}

export interface AutoAnswerQaRepository {
  getQuestionContext(questionId: string): Promise<AutoAnswerQaQuestionContext | null>;
  /**
   * Atomically persists the attributed factual AI answer when the question is still `OPEN`
   * (`answer IS NULL`). Returns `true` if persisted, `false` if already answered/hidden.
   */
  saveAutoAnswer(input: PersistAutoAnswerInput): Promise<boolean>;
  createNotification(
    input: CreateQaNotificationInput,
  ): Promise<{ readonly id: string; readonly deduplicated?: boolean } | null>;
}

export interface AutoAnswerQaDeps {
  readonly repo: AutoAnswerQaRepository;
  readonly enqueuePush?: (payload: NotificationPushJobPayload) => Promise<void>;
  readonly socketEmitter?: RealtimeSocketEmitter;
  readonly evaluateQuestion?: (
    input: AutoAnswerSellerQuestionInput,
  ) => AutoAnswerSellerQuestionOutput;
  readonly logger?: Logger;
  readonly now?: () => Date;
}

export interface AutoAnswerQaResult {
  readonly questionId: string;
  readonly listingId: string;
  readonly skipped: boolean;
  readonly skipReason?: 'NOT_FOUND' | 'ALREADY_ANSWERED' | 'HIDDEN' | 'AUTO_ANSWER_DISABLED_NO_OP';
  readonly questionStatus: QaQuestionStatus;
  readonly shouldAutoAnswer: boolean;
  readonly routeToHumanSeller: boolean;
  readonly isAutoAnswered: boolean;
  readonly reason: AutoAnswerReason | null;
  readonly answerText: string | null;
  readonly attributedAnswer: string | null;
  readonly attributionLabel: string | null;
  readonly groundedFields: readonly string[];
  readonly notificationSent: QaDomainNotificationType | null;
  readonly notifiedUserId: string | null;
  readonly pushEnqueued: boolean;
}

/**
 * Formats an attributed factual AI answer combining the grounded answer and bilingual attribution badge.
 */
export function formatAttributedAutoAnswer(answerText: string, attributionLabel: string): string {
  const trimmedAnswer = answerText.trim();
  const trimmedLabel = attributionLabel.trim();
  if (trimmedAnswer.includes(trimmedLabel)) {
    return trimmedAnswer;
  }
  return `${trimmedAnswer} — ${trimmedLabel}`;
}

function truncatePreview(text: string, maxChars = 110): string {
  const normalized = text.trim().replace(/\s+/g, ' ');
  if (normalized.length <= maxChars) {
    return normalized;
  }
  return `${normalized.slice(0, maxChars - 1)}…`;
}

/**
 * BullMQ processor for `qa.auto_answer` (`P3-WRK-01`, `01 US-06.05`, `11 §9`).
 *
 * - Evaluates public buyer questions on listings whose seller enabled `autoAnswerQaEnabled`
 *   using `@sellox/intelligence` `evaluateAutoAnswerSellerQuestion(...)`.
 * - When `shouldAutoAnswer === true`: persists the attributed factual answer
 *   (`isAutoAnswered: true`, `isAnsweredByAi: true`) and notifies the buyer (`QUESTION_ANSWERED`).
 * - When `routeToHumanSeller === true` (or seller disabled `autoAnswerQaEnabled`): leaves the
 *   question `OPEN` and sends standard `QUESTION_RECEIVED` notification to the human seller.
 */
export async function processAutoAnswerQaJob(
  rawPayload: AutoAnswerQaJobPayload,
  deps: AutoAnswerQaDeps,
): Promise<AutoAnswerQaResult> {
  const payload = AutoAnswerQaJobPayloadSchema.parse(rawPayload);
  const now = deps.now ? deps.now() : new Date();
  const evaluate = deps.evaluateQuestion ?? evaluateAutoAnswerSellerQuestion;

  const ctx = await deps.repo.getQuestionContext(payload.questionId);
  if (!ctx) {
    deps.logger?.warn(
      { questionId: payload.questionId, listingId: payload.listingId },
      'autoAnswerQa skipped: question not found',
    );
    return {
      questionId: payload.questionId,
      listingId: payload.listingId,
      skipped: true,
      skipReason: 'NOT_FOUND',
      questionStatus: 'OPEN',
      shouldAutoAnswer: false,
      routeToHumanSeller: false,
      isAutoAnswered: false,
      reason: null,
      answerText: null,
      attributedAnswer: null,
      attributionLabel: null,
      groundedFields: [],
      notificationSent: null,
      notifiedUserId: null,
      pushEnqueued: false,
    };
  }

  if (ctx.isHidden) {
    return {
      questionId: ctx.questionId,
      listingId: ctx.listingId,
      skipped: true,
      skipReason: 'HIDDEN',
      questionStatus: 'HIDDEN',
      shouldAutoAnswer: false,
      routeToHumanSeller: false,
      isAutoAnswered: false,
      reason: null,
      answerText: null,
      attributedAnswer: null,
      attributionLabel: null,
      groundedFields: [],
      notificationSent: null,
      notifiedUserId: null,
      pushEnqueued: false,
    };
  }

  if (ctx.existingAnswer != null && ctx.existingAnswer.trim().length > 0) {
    return {
      questionId: ctx.questionId,
      listingId: ctx.listingId,
      skipped: true,
      skipReason: 'ALREADY_ANSWERED',
      questionStatus: 'ANSWERED',
      shouldAutoAnswer: false,
      routeToHumanSeller: false,
      isAutoAnswered: false,
      reason: null,
      answerText: ctx.existingAnswer,
      attributedAnswer: ctx.existingAnswer,
      attributionLabel: null,
      groundedFields: [],
      notificationSent: null,
      notifiedUserId: null,
      pushEnqueued: false,
    };
  }

  const evaluation = evaluate({
    question: ctx.question,
    attributes: ctx.attributes,
    condition: ctx.condition ?? null,
    localityName: ctx.localityName ?? null,
    localityNameMl: ctx.localityNameMl ?? null,
    listingType: ctx.listingType ?? null,
    autoAnswerEnabled: ctx.autoAnswerQaEnabled,
    title: ctx.listingTitle,
    ...(ctx.categoryKey !== undefined ? { categoryKey: ctx.categoryKey } : {}),
    ...(ctx.modeKey !== undefined ? { modeKey: ctx.modeKey } : {}),
    ...(ctx.questionLanguage !== undefined ? { questionLanguage: ctx.questionLanguage } : {}),
  });

  const deepLink = `sellox://listing/${ctx.listingId}`;

  // Branch A: Grounded factual auto-answer -> persist with attribution & notify buyer
  if (
    ctx.autoAnswerQaEnabled &&
    evaluation.shouldAutoAnswer &&
    !evaluation.routeToHumanSeller &&
    evaluation.answerText !== null
  ) {
    const attributionLabel =
      evaluation.attributionLabel ||
      (evaluation.language === 'ml'
        ? AUTO_ANSWER_ATTRIBUTION.ml
        : AUTO_ANSWER_ATTRIBUTION.en);
    const attributedAnswer = formatAttributedAutoAnswer(evaluation.answerText, attributionLabel);

    const saved = await deps.repo.saveAutoAnswer({
      questionId: ctx.questionId,
      listingId: ctx.listingId,
      answerText: evaluation.answerText,
      attributedAnswer,
      attributionLabel,
      isAutoAnswered: true,
      isAnsweredByAi: true,
      language: evaluation.language,
      groundedFields: evaluation.groundedFields,
      confidence: evaluation.confidence,
      answeredAt: now,
    });

    if (!saved) {
      return {
        questionId: ctx.questionId,
        listingId: ctx.listingId,
        skipped: true,
        skipReason: 'ALREADY_ANSWERED',
        questionStatus: 'ANSWERED',
        shouldAutoAnswer: false,
        routeToHumanSeller: false,
        isAutoAnswered: false,
        reason: evaluation.reason,
        answerText: null,
        attributedAnswer: null,
        attributionLabel: null,
        groundedFields: [],
        notificationSent: null,
        notifiedUserId: null,
        pushEnqueued: false,
      };
    }

    const buyerLang: Language = ctx.askerLanguage ?? evaluation.language;
    const titleEn = `Answer on ${ctx.listingTitle}`;
    const titleMl = `${ctx.listingTitle} — നിങ്ങളുടെ ചോദ്യത്തിന് മറുപടി`;
    const bodyEn = `${truncatePreview(evaluation.answerText)} (${AUTO_ANSWER_ATTRIBUTION.en})`;
    const bodyMl = `${truncatePreview(evaluation.answerText)} (${AUTO_ANSWER_ATTRIBUTION.ml})`;
    const localizedTitle = buyerLang === 'ml' ? titleMl : titleEn;
    const localizedBody = buyerLang === 'ml' ? bodyMl : bodyEn;

    const notif = await deps.repo.createNotification({
      userId: ctx.askerId,
      type: 'QUESTION_ANSWERED',
      dbNotificationType: 'SYSTEM',
      language: buyerLang,
      title: localizedTitle,
      body: localizedBody,
      titleEn,
      titleMl,
      bodyEn,
      bodyMl,
      deepLink,
      dedupKey: `qa_answered:${ctx.questionId}:${ctx.askerId}`,
      dataJson: {
        eventType: 'QUESTION_ANSWERED',
        questionId: ctx.questionId,
        listingId: ctx.listingId,
        isAutoAnswered: true,
        attributionLabel,
        groundedFields: evaluation.groundedFields,
      },
    });

    let pushEnqueued = false;
    if (notif && !notif.deduplicated) {
      if (deps.enqueuePush) {
        const pushPayload = NotificationPushJobPayloadSchema.parse({
          notificationId: notif.id,
          userId: ctx.askerId,
          type: 'SYSTEM',
          templateVars: {
            title: titleEn,
            titleMl,
            body: bodyEn,
            bodyMl,
            eventType: 'QUESTION_ANSWERED',
            questionId: ctx.questionId,
            listingId: ctx.listingId,
          },
          deepLink,
          collapseKey: `qa_ans_${ctx.questionId}`,
          bypassQuietHours: false,
        });
        await deps.enqueuePush(pushPayload);
        pushEnqueued = true;
      }

      if (deps.socketEmitter) {
        deps.socketEmitter.emitToUser(ctx.askerId, RT_SERVER_EVENTS.NOTIFICATION_NEW, {
          notification: {
            id: notif.id,
            type: 'SYSTEM',
            title: localizedTitle,
            body: localizedBody,
            deepLink,
            createdAt: now.toISOString(),
          },
        });
      }
    }

    deps.logger?.info(
      {
        questionId: ctx.questionId,
        listingId: ctx.listingId,
        groundedFields: evaluation.groundedFields,
        language: evaluation.language,
      },
      'Auto-answered public listing Q&A question from grounded attributes',
    );

    return {
      questionId: ctx.questionId,
      listingId: ctx.listingId,
      skipped: false,
      questionStatus: 'ANSWERED',
      shouldAutoAnswer: true,
      routeToHumanSeller: false,
      isAutoAnswered: true,
      reason: evaluation.reason,
      answerText: evaluation.answerText,
      attributedAnswer,
      attributionLabel,
      groundedFields: evaluation.groundedFields,
      notificationSent: 'QUESTION_ANSWERED',
      notifiedUserId: ctx.askerId,
      pushEnqueued,
    };
  }

  // Branch B: Guardrail triggered or unstated attribute -> leave question OPEN & notify human seller
  const sellerLang: Language = ctx.sellerLanguage === 'ml' ? 'ml' : 'en';
  const askerLabelEn = ctx.askerDisplayName?.trim() || 'A buyer';
  const askerLabelMl = ctx.askerDisplayName?.trim() || 'ഒരു വാങ്ങുന്നയാൾ';
  const preview = truncatePreview(ctx.question);

  const titleEn = `New question on ${ctx.listingTitle}`;
  const titleMl = `${ctx.listingTitle} — പുതിയ ചോദ്യം`;
  const bodyEn = `${askerLabelEn} asked: "${preview}"`;
  const bodyMl = `${askerLabelMl} ചോദിച്ചു: "${preview}"`;
  const localizedTitle = sellerLang === 'ml' ? titleMl : titleEn;
  const localizedBody = sellerLang === 'ml' ? bodyMl : bodyEn;

  const notif = await deps.repo.createNotification({
    userId: ctx.sellerId,
    type: 'QUESTION_RECEIVED',
    dbNotificationType: 'SYSTEM',
    language: sellerLang,
    title: localizedTitle,
    body: localizedBody,
    titleEn,
    titleMl,
    bodyEn,
    bodyMl,
    deepLink,
    dedupKey: `qa_received:${ctx.questionId}:${ctx.sellerId}`,
    dataJson: {
      eventType: 'QUESTION_RECEIVED',
      questionId: ctx.questionId,
      listingId: ctx.listingId,
      askerId: ctx.askerId,
      routeReason: evaluation.reason,
    },
  });

  let pushEnqueued = false;
  if (notif && !notif.deduplicated) {
    if (deps.enqueuePush) {
      const pushPayload = NotificationPushJobPayloadSchema.parse({
        notificationId: notif.id,
        userId: ctx.sellerId,
        type: 'SYSTEM',
        templateVars: {
          title: titleEn,
          titleMl,
          body: bodyEn,
          bodyMl,
          eventType: 'QUESTION_RECEIVED',
          questionId: ctx.questionId,
          listingId: ctx.listingId,
        },
        deepLink,
        collapseKey: `qa_recv_${ctx.listingId}`,
        bypassQuietHours: false,
      });
      await deps.enqueuePush(pushPayload);
      pushEnqueued = true;
    }

    if (deps.socketEmitter) {
      deps.socketEmitter.emitToUser(ctx.sellerId, RT_SERVER_EVENTS.NOTIFICATION_NEW, {
        notification: {
          id: notif.id,
          type: 'SYSTEM',
          title: localizedTitle,
          body: localizedBody,
          deepLink,
          createdAt: now.toISOString(),
        },
      });
    }
  }

  deps.logger?.info(
    {
      questionId: ctx.questionId,
      listingId: ctx.listingId,
      sellerId: ctx.sellerId,
      reason: evaluation.reason,
    },
    'Routed public listing Q&A question to human seller (left OPEN)',
  );

  return {
    questionId: ctx.questionId,
    listingId: ctx.listingId,
    skipped: false,
    questionStatus: 'OPEN',
    shouldAutoAnswer: false,
    routeToHumanSeller: true,
    isAutoAnswered: false,
    reason: evaluation.reason,
    answerText: null,
    attributedAnswer: null,
    attributionLabel: null,
    groundedFields: [],
    notificationSent: 'QUESTION_RECEIVED',
    notifiedUserId: ctx.sellerId,
    pushEnqueued,
  };
}
