import {
  type AnswerQuestionRequest,
  type CreateQuestionRequest,
  type ListingQuestionDto,
  type ListingQuestionsListResponse,
  type ListingQuestionsQuery,
  QUEUE_NAMES,
  type QuestionAuthorSummaryDto,
  type VerificationType,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { Broadcaster } from '../../realtime/broadcaster.js';
import { dispatchNotification } from '../notifications/dispatcher.js';

export interface QuestionsApiServiceDeps {
  readonly prisma: PrismaClient;
  readonly queues?: QueueRegistry;
  readonly broadcaster?: Broadcaster;
  readonly now?: () => Date;
}

interface RawUserSummary {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  phoneVerified: boolean;
  emailVerified: boolean;
  govtIdVerified: boolean;
  isDealer: boolean;
}

function toAuthorSummary(user: RawUserSummary | null): QuestionAuthorSummaryDto | null {
  if (!user) {
    return null;
  }
  const verifications: VerificationType[] = [];
  if (user.phoneVerified) verifications.push('PHONE');
  if (user.emailVerified) verifications.push('EMAIL');
  if (user.govtIdVerified) verifications.push('GOVT_ID');
  if (user.isDealer) verifications.push('DEALER_GST');

  // Strict zero-PII projection: NEVER expose phone, phoneE164, email, or private location.
  return {
    id: user.id,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    verifications,
  };
}

interface RawQuestionRow {
  id: string;
  listingId: string;
  question: string;
  answer: string | null;
  answeredAt: Date | null;
  isPublic: boolean;
  isHidden: boolean;
  createdAt: Date;
  updatedAt: Date;
  asker: RawUserSummary | null;
  answeredBy: RawUserSummary | null;
}

function toQuestionDto(row: RawQuestionRow): ListingQuestionDto {
  return {
    id: row.id,
    listingId: row.listingId,
    asker: toAuthorSummary(row.asker),
    body: row.question,
    answer: row.answer,
    answeredBy: toAuthorSummary(row.answeredBy),
    answeredAt: row.answeredAt ? row.answeredAt.toISOString() : null,
    isPinned: false,
    isVisible: row.isPublic && !row.isHidden,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const QUESTION_SELECT = {
  id: true,
  listingId: true,
  question: true,
  answer: true,
  answeredAt: true,
  isPublic: true,
  isHidden: true,
  createdAt: true,
  updatedAt: true,
  asker: {
    select: {
      id: true,
      displayName: true,
      avatarUrl: true,
      phoneVerified: true,
      emailVerified: true,
      govtIdVerified: true,
      isDealer: true,
    },
  },
  answeredBy: {
    select: {
      id: true,
      displayName: true,
      avatarUrl: true,
      phoneVerified: true,
      emailVerified: true,
      govtIdVerified: true,
      isDealer: true,
    },
  },
} as const;

/**
 * Public Listing Q&A Service (`P2-API-04`).
 * Owner-only answering, strict zero-PII author projection.
 */
export class QuestionsApiService {
  private readonly prisma: PrismaClient;
  private readonly queues?: QueueRegistry;
  private readonly broadcaster?: Broadcaster;
  private readonly now: () => Date;

  constructor(deps: QuestionsApiServiceDeps) {
    this.prisma = deps.prisma;
    if (deps.queues !== undefined) {
      this.queues = deps.queues;
    }
    if (deps.broadcaster !== undefined) {
      this.broadcaster = deps.broadcaster;
    }
    this.now = deps.now ?? (() => new Date());
  }

  public async listQuestions(
    listingId: string,
    query: ListingQuestionsQuery,
  ): Promise<ListingQuestionsListResponse> {
    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
      select: { id: true, deletedAt: true },
    });
    if (!listing || listing.deletedAt !== null) {
      throw new ApiHttpError('NOT_FOUND', `Listing "${listingId}" not found`);
    }

    const where = {
      listingId,
      isPublic: true,
      isHidden: false,
      ...(query.answeredOnly ? { answer: { not: null } } : {}),
    };

    const [rows, totalCount, unansweredCount] = await Promise.all([
      this.prisma.listingQuestion.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: query.limit + 1,
        select: QUESTION_SELECT,
      }),
      this.prisma.listingQuestion.count({
        where: { listingId, isPublic: true, isHidden: false },
      }),
      this.prisma.listingQuestion.count({
        where: { listingId, isPublic: true, isHidden: false, answer: null },
      }),
    ]);

    const hasMore = rows.length > query.limit;
    const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];

    return {
      items: pageRows.map((row) => toQuestionDto(row)),
      totalCount,
      unansweredCount,
      pagination: {
        cursor: query.cursor ?? null,
        nextCursor: hasMore && lastRow ? lastRow.id : null,
        hasMore,
        limit: query.limit,
      },
    };
  }

  public async askQuestion(
    listingId: string,
    askerId: string,
    body: CreateQuestionRequest,
  ): Promise<ListingQuestionDto> {
    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
      select: { id: true, sellerId: true, status: true, deletedAt: true },
    });
    if (!listing || listing.deletedAt !== null) {
      throw new ApiHttpError('NOT_FOUND', `Listing "${listingId}" not found`);
    }
    if (listing.sellerId === askerId) {
      throw new ApiHttpError('VALIDATION_ERROR', 'Listing owners cannot ask questions on their own listing');
    }
    if (listing.status !== 'ACTIVE' && listing.status !== 'RESERVED') {
      throw new ApiHttpError('CONFLICT', 'Questions can only be asked on active or reserved listings');
    }

    const created = await this.prisma.listingQuestion.create({
      data: {
        listingId,
        askerId,
        question: body.body,
        isPublic: true,
        isHidden: false,
      },
      select: QUESTION_SELECT,
    });

    try {
      const preview = body.body.trim().slice(0, 140);
      await dispatchNotification(
        {
          prisma: this.prisma,
          ...(this.broadcaster !== undefined ? { broadcaster: this.broadcaster } : {}),
          ...(this.queues !== undefined ? { queues: this.queues } : {}),
        },
        {
          userId: listing.sellerId,
          type: 'SYSTEM',
          titleEn: 'New question on your listing',
          titleMl: 'നിങ്ങളുടെ പരസ്യത്തിൽ പുതിയ ചോദ്യം',
          bodyEn: preview,
          bodyMl: preview,
          deepLink: `sellox://listing/${listingId}`,
          entityType: 'listing',
          entityId: listingId,
          data: {
            kind: 'QUESTION_RECEIVED',
            questionId: created.id,
            listingId,
          },
        },
      );
    } catch {
      // Non-fatal notification dispatch failure
    }

    const autoAnswerQueue = (QUEUE_NAMES as Record<string, string>)['AUTO_ANSWER_QA'];
    if (this.queues && autoAnswerQueue) {
      await (
        this.queues as unknown as {
          enqueue(name: string, data: unknown): Promise<unknown>;
        }
      )
        .enqueue(autoAnswerQueue, {
          questionId: created.id,
          listingId,
          askerId,
        })
        .catch(() => {
          // Non-fatal auto-answer QA enqueue failure
        });
    }

    return toQuestionDto({
      ...created,
      asker: body.isAnonymous ? null : created.asker,
    });
  }

  public async answerQuestion(
    questionId: string,
    actorId: string,
    body: AnswerQuestionRequest,
  ): Promise<ListingQuestionDto> {
    const existing = await this.prisma.listingQuestion.findUnique({
      where: { id: questionId },
      select: {
        id: true,
        listingId: true,
        askerId: true,
        isHidden: true,
        listing: {
          select: { sellerId: true, deletedAt: true },
        },
      },
    });

    if (!existing || existing.listing.deletedAt !== null || existing.isHidden) {
      throw new ApiHttpError('NOT_FOUND', `Question "${questionId}" not found`);
    }
    if (existing.listing.sellerId !== actorId) {
      throw new ApiHttpError('FORBIDDEN', 'Only the listing owner can answer public questions');
    }

    const updated = await this.prisma.listingQuestion.update({
      where: { id: questionId },
      data: {
        answer: body.answer,
        answeredById: actorId,
        answeredAt: this.now(),
        version: { increment: 1 },
      },
      select: QUESTION_SELECT,
    });

    const recipientId = existing.askerId ?? updated.asker?.id;
    if (recipientId && recipientId !== actorId) {
      try {
        const preview = body.answer.trim().slice(0, 140);
        await dispatchNotification(
          {
            prisma: this.prisma,
            ...(this.broadcaster !== undefined ? { broadcaster: this.broadcaster } : {}),
            ...(this.queues !== undefined ? { queues: this.queues } : {}),
          },
          {
            userId: recipientId,
            type: 'SYSTEM',
            titleEn: 'Seller answered your question',
            titleMl: 'വിൽപ്പനക്കാരൻ നിങ്ങളുടെ ചോദ്യത്തിന് മറുപടി നൽകി',
            bodyEn: preview,
            bodyMl: preview,
            deepLink: `sellox://listing/${existing.listingId}`,
            entityType: 'listing',
            entityId: existing.listingId,
            data: {
              kind: 'QUESTION_ANSWERED',
              questionId: updated.id,
              listingId: existing.listingId,
            },
          },
        );
      } catch {
        // Non-fatal notification dispatch failure
      }
    }

    return toQuestionDto(updated);
  }
}
