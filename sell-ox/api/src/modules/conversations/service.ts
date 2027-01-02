import {
  type ConversationDetailDto,
  type ConversationStatus,
  type MessageDto,
  QUEUE_NAMES,
  type VerificationType,
} from '@sellox/contracts';
import type { OfferStatus, Prisma, PrismaClient, VisitStatus } from '@sellox/db';
import {
  type ConversationService,
  DomainError,
  type MachineContext,
} from '@sellox/domain';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { S3Service } from '../../plugins/s3.js';
import type { Broadcaster } from '../../realtime/broadcaster.js';
import { isChatPhotoReady, mapChatPhoto } from '../media/chatMedia.js';
import { dispatchNotification } from '../notifications/dispatcher.js';

export interface ConversationsServiceDeps {
  readonly prisma: PrismaClient;
  readonly conversationService: ConversationService;
  readonly queues: QueueRegistry;
  readonly s3: S3Service;
  readonly broadcaster?: Broadcaster;
  readonly now?: () => Date;
}

interface CursorPayload {
  readonly v: 1;
  readonly s: string | null;
  readonly id: string;
}

function encodeCursor(date: Date | null, id: string): string {
  const payload: CursorPayload = {
    v: 1,
    s: date ? date.toISOString() : null,
    id,
  };
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

function decodeCursor(raw: string): CursorPayload {
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    ) as Partial<CursorPayload>;
    if (
      parsed.v !== 1 ||
      typeof parsed.id !== 'string' ||
      (parsed.s !== null && (typeof parsed.s !== 'string' || Number.isNaN(Date.parse(parsed.s))))
    ) {
      throw new Error('Invalid cursor');
    }
    return { v: 1, s: parsed.s, id: parsed.id };
  } catch {
    throw new ApiHttpError('VALIDATION_ERROR', 'Invalid pagination cursor');
  }
}

function formatInr(amount: number, listingType: string): { formatted: string; shortFormatted: string } {
  if (listingType === 'GIVEAWAY' || amount === 0) {
    return { formatted: 'Free', shortFormatted: 'Free' };
  }
  const formatted = `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount)}`;
  let shortFormatted = formatted;
  if (amount >= 10_000_000) {
    shortFormatted = `₹${(amount / 10_000_000).toFixed(amount % 10_000_000 === 0 ? 0 : 1)} Cr`;
  } else if (amount >= 100_000) {
    shortFormatted = `₹${(amount / 100_000).toFixed(amount % 100_000 === 0 ? 0 : 1)} L`;
  } else if (amount >= 1_000) {
    shortFormatted = `₹${(amount / 1_000).toFixed(amount % 1_000 === 0 ? 0 : 1)}k`;
  }
  return { formatted, shortFormatted };
}

function buildUserVerifications(user: {
  phoneVerified: boolean;
  emailVerified: boolean;
  govtIdVerified: boolean;
}): VerificationType[] {
  const out: VerificationType[] = [];
  if (user.phoneVerified) out.push('PHONE');
  if (user.emailVerified) out.push('EMAIL');
  if (user.govtIdVerified) out.push('GOVT_ID');
  return out;
}

function mapDomainErrorToHttp(err: unknown): never {
  if (err instanceof ApiHttpError) {
    throw err;
  }
  if (err instanceof DomainError) {
    throw new ApiHttpError(err.code, err.message, { cause: err });
  }
  throw err;
}

const ACTIVE_OFFER_STATUSES: OfferStatus[] = ['PENDING', 'COUNTERED'];
const UPCOMING_VISIT_STATUSES: VisitStatus[] = ['PROPOSED', 'CONFIRMED', 'RESCHEDULED'];

const CONVERSATION_INCLUDE = {
  listing: {
    select: {
      id: true,
      publicCode: true,
      title: true,
      priceInr: true,
      negotiable: true,
      listingType: true,
      status: true,
      modeKey: true,
      categoryKey: true,
      media: {
        orderBy: { sortOrder: 'asc' },
        take: 1,
      },
    },
  },
  buyer: {
    select: {
      id: true,
      displayName: true,
      avatarUrl: true,
      phoneVerified: true,
      emailVerified: true,
      govtIdVerified: true,
      lastActiveAt: true,
    },
  },
  seller: {
    select: {
      id: true,
      displayName: true,
      avatarUrl: true,
      phoneVerified: true,
      emailVerified: true,
      govtIdVerified: true,
      lastActiveAt: true,
    },
  },
  lastMessage: true,
  offers: {
    where: { status: { in: ACTIVE_OFFER_STATUSES } },
    orderBy: { createdAt: 'desc' },
    take: 1,
  },
  visits: {
    where: { status: { in: UPCOMING_VISIT_STATUSES } },
    orderBy: { scheduledAt: 'asc' },
    take: 1,
  },
} satisfies Prisma.ConversationInclude;

type HydratedConversationRow = Awaited<
  ReturnType<PrismaClient['conversation']['findUnique']>
> & {
  listing: {
    id: string;
    publicCode: string;
    title: string;
    priceInr: number;
    negotiable: boolean;
    listingType: 'SALE' | 'RENT' | 'GIVEAWAY';
    status:
      | 'DRAFT'
      | 'PENDING_REVIEW'
      | 'ACTIVE'
      | 'PAUSED'
      | 'RESERVED'
      | 'SOLD'
      | 'EXPIRED'
      | 'REMOVED'
      | 'REJECTED';
    modeKey: string;
    categoryKey: string;
    media: Array<{
      id: string;
      type: 'IMAGE' | 'VIDEO';
      status: 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED' | 'REJECTED';
      sortOrder: number;
      width: number | null;
      height: number | null;
      durationS: number | null;
      blurhash: string | null;
      takenInApp: boolean;
      urlThumb: string | null;
      urlCard: string | null;
      urlFull: string | null;
    }>;
  };
  buyer: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
    phoneVerified: boolean;
    emailVerified: boolean;
    govtIdVerified: boolean;
    lastActiveAt: Date | null;
  };
  seller: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
    phoneVerified: boolean;
    emailVerified: boolean;
    govtIdVerified: boolean;
    lastActiveAt: Date | null;
  };
  lastMessage: {
    id: string;
    conversationId: string;
    senderId: string | null;
    type: 'TEXT' | 'IMAGE' | 'OFFER' | 'VISIT' | 'SYSTEM';
    body: string | null;
    mediaUrl: string | null;
    riskFlags: string[];
    clientMsgId: string | null;
    createdAt: Date;
  } | null;
  offers: Array<{
    id: string;
    conversationId: string;
    senderId: string;
    amountInr: number;
    note: string | null;
    exchangeText: string | null;
    status: 'PENDING' | 'COUNTERED' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | 'EXPIRED';
    counterOfId: string | null;
    expiresAt: Date;
    createdAt: Date;
    respondedAt: Date | null;
  }>;
  visits: Array<{
    id: string;
    conversationId: string;
    proposedById: string;
    scheduledAt: Date;
    status: 'PROPOSED' | 'CONFIRMED' | 'RESCHEDULED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW';
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  }>;
};

async function mapMessageRow(
  msg: Omit<NonNullable<NonNullable<HydratedConversationRow>['lastMessage']>, 'riskFlags'>,
  s3: S3Service,
): Promise<MessageDto> {
  return {
    id: msg.id,
    conversationId: msg.conversationId,
    senderId: msg.senderId,
    type: msg.type,
    body: msg.body,
    ...(msg.type === 'IMAGE' ? { media: await mapChatPhoto(s3, msg) } : {}),
    riskWarnings: [],
    clientTempId: msg.clientMsgId,
    createdAt: msg.createdAt.toISOString(),
  };
}

async function mapConversationRow(
  row: NonNullable<HydratedConversationRow>,
  viewerId: string,
  s3: S3Service,
): Promise<ConversationDetailDto> {
  const isBuyer = row.buyerId === viewerId;
  const counterpart = isBuyer ? row.seller : row.buyer;
  const thumb = row.listing.media[0] ?? null;
  const { formatted, shortFormatted } = formatInr(row.listing.priceInr, row.listing.listingType);
  const activeOffer = row.offers[0] ?? null;
  const upcomingVisit = row.visits[0] ?? null;

  return {
    id: row.id,
    listing: {
      id: row.listing.id,
      publicCode: row.listing.publicCode,
      title: row.listing.title,
      price: {
        amountInr: row.listing.priceInr,
        formatted,
        shortFormatted,
        negotiable: row.listing.negotiable,
        listingType: row.listing.listingType,
      },
      status: row.listing.status,
      thumbnail: thumb
        ? {
            id: thumb.id,
            type: thumb.type,
            status: thumb.status,
            sortOrder: thumb.sortOrder,
            width: thumb.width,
            height: thumb.height,
            durationSec: thumb.durationS,
            blurHash: thumb.blurhash,
            takenInApp: thumb.takenInApp,
            variants: {
              thumb320: thumb.urlThumb,
              card720: thumb.urlCard,
              full1440: thumb.urlFull,
              poster720: null,
              video720p: null,
            },
          }
        : null,
      modeKey: row.listing.modeKey as ConversationDetailDto['listing']['modeKey'],
      categoryKey: row.listing.categoryKey,
    },
    buyerId: row.buyerId,
    sellerId: row.sellerId,
    counterpart: {
      id: counterpart.id,
      displayName: counterpart.displayName,
      avatarUrl: counterpart.avatarUrl,
      verifications: buildUserVerifications(counterpart),
      lastActiveAt: counterpart.lastActiveAt ? counterpart.lastActiveAt.toISOString() : null,
    },
    status: row.status,
    dealStage: row.dealStage,
    unreadCount: isBuyer ? row.buyerUnreadCount : row.sellerUnreadCount,
    isArchived: isBuyer ? row.buyerArchived : row.sellerArchived,
    isMuted: isBuyer ? row.buyerMuted : row.sellerMuted,
    lastMessage: row.lastMessage ? await mapMessageRow(row.lastMessage, s3) : null,
    activeOffer: activeOffer
      ? {
          id: activeOffer.id,
          conversationId: activeOffer.conversationId,
          senderId: activeOffer.senderId,
          amountInr: activeOffer.amountInr,
          note: activeOffer.note,
          exchangeText: activeOffer.exchangeText,
          status: activeOffer.status,
          counterOfId: activeOffer.counterOfId,
          expiresAt: activeOffer.expiresAt.toISOString(),
          createdAt: activeOffer.createdAt.toISOString(),
          respondedAt: activeOffer.respondedAt ? activeOffer.respondedAt.toISOString() : null,
        }
      : null,
    upcomingVisit: upcomingVisit
      ? {
          id: upcomingVisit.id,
          conversationId: upcomingVisit.conversationId,
          proposedById: upcomingVisit.proposedById,
          scheduledAt: upcomingVisit.scheduledAt.toISOString(),
          status: upcomingVisit.status,
          safeMeetSpot: null,
          customLocation: null,
          notes: upcomingVisit.notes,
          createdAt: upcomingVisit.createdAt.toISOString(),
          updatedAt: upcomingVisit.updatedAt.toISOString(),
        }
      : null,
    counterpartLastReadAt: isBuyer
      ? row.sellerLastReadAt
        ? row.sellerLastReadAt.toISOString()
        : null
      : row.buyerLastReadAt
        ? row.buyerLastReadAt.toISOString()
        : null,
    exactLocationRevealed: row.exactLocationRevealedToBuyer,
    canSendMessages: row.status === 'OPEN',
    canMakeOffer:
      row.status === 'OPEN' &&
      row.listing.status === 'ACTIVE' &&
      row.listing.listingType !== 'GIVEAWAY',
    version: row.version,
    lastMessageAt: row.lastMessageAt ? row.lastMessageAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class ConversationsApiService {
  private readonly prisma: PrismaClient;
  private readonly conversationService: ConversationService;
  private readonly queues: QueueRegistry;
  private readonly s3: S3Service;
  private readonly broadcaster?: Broadcaster;
  private readonly getNow: () => Date;

  constructor(deps: ConversationsServiceDeps) {
    this.prisma = deps.prisma;
    this.conversationService = deps.conversationService;
    this.queues = deps.queues;
    this.s3 = deps.s3;
    if (deps.broadcaster !== undefined) {
      this.broadcaster = deps.broadcaster;
    }
    this.getNow = deps.now ?? (() => new Date());
  }

  private async loadActorContext(userId: string): Promise<MachineContext> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        status: true,
        phoneVerified: true,
        isDealer: true,
        quotaTier: true,
        createdAt: true,
      },
    });
    if (!user) {
      throw new ApiHttpError('UNAUTHORIZED', 'Authenticated user no longer exists');
    }
    return {
      now: this.getNow(),
      actorId: user.id,
      actorRole: user.role,
      actorStatus: user.status,
      actorKind: user.role,
      actor: {
        kind: user.role,
        userId: user.id,
        role: user.role,
        userStatus: user.status,
        phoneVerified: user.phoneVerified,
        isPro: user.isDealer || user.quotaTier === 'PRO',
        accountCreatedAt: user.createdAt,
      },
    };
  }

  private async loadHydratedConversation(
    conversationId: string,
    viewerId: string,
  ): Promise<ConversationDetailDto> {
    const row = (await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: CONVERSATION_INCLUDE,
    })) as HydratedConversationRow | null;
    if (!row) {
      throw new ApiHttpError('NOT_FOUND', 'Conversation not found');
    }
    if (row.buyerId !== viewerId && row.sellerId !== viewerId) {
      throw new ApiHttpError('FORBIDDEN', 'You are not a participant in this conversation');
    }
    return mapConversationRow(row, viewerId, this.s3);
  }

  private async emitMessageSideEffects(input: {
    readonly conversationId: string;
    readonly buyerId: string;
    readonly sellerId: string;
    readonly senderId: string;
    readonly message: MessageDto;
    readonly dealStage: ConversationDetailDto['dealStage'];
    readonly buyerUnreadCount: number;
    readonly sellerUnreadCount: number;
    readonly lastMessageAt: string;
  }): Promise<void> {
    const recipientId =
      input.senderId === input.buyerId ? input.sellerId : input.buyerId;

    this.broadcaster?.messageNew(input.conversationId, recipientId, {
      conversationId: input.conversationId,
      message: input.message,
    });

    if (input.message.clientTempId) {
      this.broadcaster?.messageAck(input.senderId, {
        conversationId: input.conversationId,
        clientTempId: input.message.clientTempId,
        messageId: input.message.id,
        createdAt: input.message.createdAt,
      });
    }

    this.broadcaster?.conversationUpdated(input.buyerId, input.sellerId, {
      conversation: {
        id: input.conversationId,
        buyerId: input.buyerId,
        sellerId: input.sellerId,
        status: 'OPEN',
        dealStage: input.dealStage,
        unreadCount: input.buyerUnreadCount + input.sellerUnreadCount,
        lastMessageAt: input.lastMessageAt,
        createdAt: input.message.createdAt,
      },
    });

    try {
      const [sender, conversation] = await Promise.all([
        this.prisma.user
          .findUnique({
            where: { id: input.senderId },
            select: { displayName: true },
          })
          .catch(() => null),
        this.prisma.conversation
          .findUnique({
            where: { id: input.conversationId },
            select: { listing: { select: { title: true } } },
          })
          .catch(() => null),
      ]);

      const senderName = sender?.displayName?.trim() || '';
      const listingTitle = conversation?.listing?.title?.trim() || '';
      const trimmedBody = input.message.body?.trim() ?? '';
      const previewEn = trimmedBody.length > 0 ? trimmedBody.slice(0, 120) : 'Sent an image';
      const previewMl = trimmedBody.length > 0 ? trimmedBody.slice(0, 120) : 'ചിത്രം അയച്ചു';
      const titleEn = senderName || 'New message';
      const titleMl = senderName || 'പുതിയ സന്ദേശം';
      const bodyEn = listingTitle ? `${listingTitle}: ${previewEn}` : previewEn;
      const bodyMl = listingTitle ? `${listingTitle}: ${previewMl}` : previewMl;

      await dispatchNotification(
        {
          prisma: this.prisma,
          queues: this.queues,
          ...(this.broadcaster !== undefined ? { broadcaster: this.broadcaster } : {}),
        },
        {
          userId: recipientId,
          type: 'NEW_MESSAGE',
          titleEn,
          titleMl,
          bodyEn,
          bodyMl,
          deepLink: `sellox://deals/${input.conversationId}`,
          entityType: 'conversation',
          entityId: input.conversationId,
          templateVars: {
            senderName: titleEn,
            listingTitle,
            preview: previewEn,
            conversationId: input.conversationId,
          },
          bypassQuietHours: true,
        },
      );
    } catch {
      // Non-fatal notification dispatch failure
    }

    if (this.queues && input.message.body && input.message.body.trim().length > 0) {
      await this.queues
        .enqueue(QUEUE_NAMES.CHAT_RISK_SCAN, {
          messageId: input.message.id,
          conversationId: input.conversationId,
          senderId: input.senderId,
        })
        .catch(() => {
          // Non-fatal chat risk scan enqueue failure
        });
    }
  }

  public async listConversations(input: {
    readonly userId: string;
    readonly role: 'all' | 'buyer' | 'seller';
    readonly mode?: string;
    readonly status?: ConversationStatus;
    readonly listingId?: string;
    readonly limit: number;
    readonly cursor?: string;
  }): Promise<{
    data: ConversationDetailDto[];
    cursor: string | null;
    nextCursor: string | null;
    hasMore: boolean;
  }> {
    const decoded = input.cursor ? decodeCursor(input.cursor) : null;
    const roleClause =
      input.role === 'buyer'
        ? { buyerId: input.userId }
        : input.role === 'seller'
          ? { sellerId: input.userId }
          : { OR: [{ buyerId: input.userId }, { sellerId: input.userId }] };

    const where: Record<string, unknown> = {
      AND: [
        roleClause,
        ...(input.status ? [{ status: input.status }] : []),
        ...(input.listingId ? [{ listingId: input.listingId }] : []),
        ...(input.mode && input.mode !== 'all' ? [{ listing: { modeKey: input.mode } }] : []),
        ...(decoded && decoded.s
          ? [
              {
                OR: [
                  { lastMessageAt: { lt: new Date(decoded.s) } },
                  { lastMessageAt: new Date(decoded.s), id: { gt: decoded.id } },
                ],
              },
            ]
          : []),
      ],
    };

    const rows = (await this.prisma.conversation.findMany({
      where,
      orderBy: [{ lastMessageAt: 'desc' }, { id: 'asc' }],
      take: input.limit + 1,
      include: CONVERSATION_INCLUDE,
    })) as unknown as NonNullable<HydratedConversationRow>[];

    const hasMore = rows.length > input.limit;
    const pageRows = hasMore ? rows.slice(0, input.limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && lastRow ? encodeCursor(lastRow.lastMessageAt, lastRow.id) : null;

    return {
      data: await Promise.all(
        pageRows.map((row) => mapConversationRow(row, input.userId, this.s3)),
      ),
      cursor: input.cursor ?? null,
      nextCursor,
      hasMore,
    };
  }

  public async startOrGetConversation(input: {
    readonly userId: string;
    readonly listingId: string;
    readonly initialMessage?: string;
  }): Promise<{ created: boolean; data: ConversationDetailDto }> {
    const ctx = await this.loadActorContext(input.userId);
    let result;
    try {
      result = await this.conversationService.startOrGetConversation(
        {
          listingId: input.listingId,
          buyerId: input.userId,
          ...(input.initialMessage !== undefined
            ? { initialMessage: { body: input.initialMessage, kind: 'TEXT' } }
            : {}),
        },
        ctx,
      );
    } catch (err) {
      mapDomainErrorToHttp(err);
    }

    const dto = await this.loadHydratedConversation(result.conversation.id, input.userId);

    if (result.created && result.message) {
      await this.emitMessageSideEffects({
        conversationId: result.conversation.id,
        buyerId: result.conversation.buyerId,
        sellerId: result.conversation.sellerId,
        senderId: input.userId,
        message: await mapMessageRow(result.message, this.s3),
        dealStage: result.conversation.dealStage,
        buyerUnreadCount: result.conversation.buyerUnreadCount,
        sellerUnreadCount: result.conversation.sellerUnreadCount,
        lastMessageAt: (result.conversation.lastMessageAt ?? result.message.createdAt).toISOString(),
      });
    }

    return { created: result.created, data: dto };
  }

  public getConversation(conversationId: string, viewerId: string): Promise<ConversationDetailDto> {
    return this.loadHydratedConversation(conversationId, viewerId);
  }

  public async listMessages(input: {
    readonly conversationId: string;
    readonly viewerId: string;
    readonly limit: number;
    readonly cursor?: string;
    readonly after?: string;
  }): Promise<{
    data: MessageDto[];
    cursor: string | null;
    nextCursor: string | null;
    hasMore: boolean;
  }> {
    const conv = await this.prisma.conversation.findUnique({
      where: { id: input.conversationId },
      select: { id: true, buyerId: true, sellerId: true },
    });
    if (!conv) {
      throw new ApiHttpError('NOT_FOUND', 'Conversation not found');
    }
    if (conv.buyerId !== input.viewerId && conv.sellerId !== input.viewerId) {
      throw new ApiHttpError('FORBIDDEN', 'You are not a participant in this conversation');
    }

    // Reconnect backfill mode: `?after={messageId}` ordered oldest-first
    if (input.after) {
      const anchor = await this.prisma.message.findFirst({
        where: { id: input.after, conversationId: input.conversationId },
        select: { id: true, createdAt: true },
      });
      if (!anchor) {
        throw new ApiHttpError('NOT_FOUND', 'Anchor message not found in conversation');
      }

      const rows = await this.prisma.message.findMany({
        where: {
          conversationId: input.conversationId,
          deletedAt: null,
          OR: [
            { createdAt: { gt: anchor.createdAt } },
            { createdAt: anchor.createdAt, id: { gt: anchor.id } },
          ],
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: input.limit + 1,
      });

      const hasMore = rows.length > input.limit;
      const pageRows = hasMore ? rows.slice(0, input.limit) : rows;
      return {
        data: await Promise.all(pageRows.map((row) => mapMessageRow(row, this.s3))),
        cursor: input.after,
        nextCursor: hasMore && pageRows.length > 0 ? pageRows[pageRows.length - 1]!.id : null,
        hasMore,
      };
    }

    // Backward history mode: newest-first cursor pagination
    const decoded = input.cursor ? decodeCursor(input.cursor) : null;
    const rows = await this.prisma.message.findMany({
      where: {
        conversationId: input.conversationId,
        deletedAt: null,
        ...(decoded && decoded.s
          ? {
              OR: [
                { createdAt: { lt: new Date(decoded.s) } },
                { createdAt: new Date(decoded.s), id: { gt: decoded.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: input.limit + 1,
    });

    const hasMore = rows.length > input.limit;
    const pageRows = hasMore ? rows.slice(0, input.limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor = hasMore && lastRow ? encodeCursor(lastRow.createdAt, lastRow.id) : null;

    return {
      data: await Promise.all(pageRows.map((row) => mapMessageRow(row, this.s3))),
      cursor: input.cursor ?? null,
      nextCursor,
      hasMore,
    };
  }

  public async sendMessage(input: {
    readonly conversationId: string;
    readonly senderId: string;
    readonly type: 'TEXT' | 'IMAGE';
    readonly body?: string;
    readonly mediaId?: string;
    readonly clientTempId?: string;
  }): Promise<MessageDto> {
    if (input.mediaId && !(await isChatPhotoReady(this.s3, input.senderId, input.mediaId))) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        'The photo is not ready yet. Wait a moment and try again.',
      );
    }
    const ctx = await this.loadActorContext(input.senderId);
    let result;
    try {
      result = await this.conversationService.sendMessage(
        {
          conversationId: input.conversationId,
          body: input.body ?? '',
          messageKind: input.type,
          ...(input.mediaId !== undefined ? { mediaId: input.mediaId } : {}),
          ...(input.clientTempId !== undefined ? { clientMsgId: input.clientTempId } : {}),
        },
        ctx,
      );
    } catch (err) {
      mapDomainErrorToHttp(err);
    }

    if (!result.message) {
      throw new ApiHttpError('INTERNAL_ERROR', 'Message persistence returned empty record');
    }

    const dto: MessageDto = {
      ...(await mapMessageRow(result.message, this.s3)),
      clientTempId: result.message.clientMsgId ?? input.clientTempId ?? null,
    };

    if (result.created) {
      await this.emitMessageSideEffects({
        conversationId: result.conversation.id,
        buyerId: result.conversation.buyerId,
        sellerId: result.conversation.sellerId,
        senderId: input.senderId,
        message: dto,
        dealStage: result.conversation.dealStage,
        buyerUnreadCount: result.conversation.buyerUnreadCount,
        sellerUnreadCount: result.conversation.sellerUnreadCount,
        lastMessageAt: (result.conversation.lastMessageAt ?? result.message.createdAt).toISOString(),
      });
    }

    return dto;
  }

  public async markRead(input: {
    readonly conversationId: string;
    readonly userId: string;
    readonly lastReadMessageId: string;
  }): Promise<{ conversationId: string; unreadCount: number; lastReadMessageId: string }> {
    const ctx = await this.loadActorContext(input.userId);
    let result;
    try {
      result = await this.conversationService.markRead(input.conversationId, ctx);
    } catch (err) {
      mapDomainErrorToHttp(err);
    }

    const isBuyer = result.conversation.buyerId === input.userId;
    const counterpartyId = isBuyer
      ? result.conversation.sellerId
      : result.conversation.buyerId;

    this.broadcaster?.messageRead(input.conversationId, counterpartyId, {
      conversationId: input.conversationId,
      userId: input.userId,
      lastReadMessageId: input.lastReadMessageId,
      readAt: ctx.now.toISOString(),
    });

    return {
      conversationId: input.conversationId,
      unreadCount: 0,
      lastReadMessageId: input.lastReadMessageId,
    };
  }

  public async archiveConversation(input: {
    readonly conversationId: string;
    readonly userId: string;
    readonly archived: boolean;
  }): Promise<{ id: string; archived: boolean }> {
    const conv = await this.prisma.conversation.findUnique({
      where: { id: input.conversationId },
      select: { id: true, buyerId: true, sellerId: true },
    });
    if (!conv) {
      throw new ApiHttpError('NOT_FOUND', 'Conversation not found');
    }
    if (conv.buyerId !== input.userId && conv.sellerId !== input.userId) {
      throw new ApiHttpError('FORBIDDEN', 'You are not a participant in this conversation');
    }

    const isBuyer = conv.buyerId === input.userId;
    await this.prisma.conversation.update({
      where: { id: conv.id },
      data: isBuyer
        ? { buyerArchived: input.archived, version: { increment: 1 } }
        : { sellerArchived: input.archived, version: { increment: 1 } },
    });

    return { id: conv.id, archived: input.archived };
  }
}
