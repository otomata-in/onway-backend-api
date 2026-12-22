import type { ListingStatus, MessageKind, MessageType } from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';
import {
  startConversation,
  transitionConversation,
  type ConversationSideEffect,
  type ConversationSnapshot,
} from '../machines/conversationMachine.js';
import type { MachineContext } from '../machines/types.js';

const MS_PER_DAY = 86_400_000;
const MS_PER_MINUTE = 60_000;

export interface ConversationListingContext {
  readonly id: string;
  readonly sellerId: string;
  readonly status: ListingStatus;
}

export interface PersistedMessageRecord {
  readonly id: string;
  readonly conversationId: string;
  readonly senderId: string | null;
  readonly type: MessageType;
  readonly body: string | null;
  readonly mediaUrl: string | null;
  readonly clientMsgId: string | null;
  readonly createdAt: Date;
}

export interface StartConversationServiceInput {
  readonly id?: string;
  readonly listingId: string;
  readonly buyerId: string;
  readonly initialMessage?: {
    readonly messageId?: string;
    readonly body: string;
    readonly kind?: Extract<MessageKind, 'TEXT' | 'IMAGE'>;
    readonly mediaId?: string;
    readonly clientMsgId?: string;
  };
}

export interface SendMessageServiceInput {
  readonly conversationId: string;
  readonly messageId?: string;
  readonly body: string;
  readonly messageKind?: MessageKind;
  readonly mediaId?: string;
  readonly mediaUrl?: string | null;
  readonly clientMsgId?: string | null;
  readonly expectedVersion?: number;
}

export interface ConversationServiceResult {
  readonly conversation: ConversationSnapshot;
  readonly message: PersistedMessageRecord | null;
  readonly created: boolean;
  readonly events: readonly DomainEvent[];
  readonly effects: readonly ConversationSideEffect[];
}

export interface ConversationTx {
  findListingContext(listingId: string): Promise<ConversationListingContext | null>;
  findConversationByListingAndBuyer(
    listingId: string,
    buyerId: string,
  ): Promise<ConversationSnapshot | null>;
  findConversationForUpdate(conversationId: string): Promise<ConversationSnapshot | null>;
  hasActiveBlockBetween(userA: string, userB: string): Promise<boolean>;
  countNewConversationsStartedSince(buyerId: string, since: Date): Promise<number>;
  countMessagesSentSince(senderId: string, since: Date): Promise<number>;
  findMessageByClientMsgId(
    conversationId: string,
    clientMsgId: string,
  ): Promise<PersistedMessageRecord | null>;
  createConversation(snapshot: ConversationSnapshot): Promise<ConversationSnapshot>;
  updateConversationWithCas(
    conversationId: string,
    expectedVersion: number,
    next: ConversationSnapshot,
  ): Promise<ConversationSnapshot | null>;
  createMessage(record: PersistedMessageRecord): Promise<PersistedMessageRecord>;
  incrementListingChatsCount(listingId: string): Promise<void>;
}

export interface ConversationRepository {
  runInTransaction<T>(fn: (tx: ConversationTx) => Promise<T>): Promise<T>;
}

export interface ConversationServiceDeps {
  readonly repo: ConversationRepository;
  readonly generateId?: () => string;
}

function defaultId(): string {
  return globalThis.crypto.randomUUID();
}

function toDbMessageType(kind: MessageKind): MessageType {
  switch (kind) {
    case 'IMAGE':
      return 'IMAGE';
    case 'OFFER':
      return 'OFFER';
    case 'VISIT':
      return 'VISIT';
    case 'SYSTEM':
      return 'SYSTEM';
    default:
      return 'TEXT';
  }
}

/**
 * Transactional Conversation & Message Service (`P1-DOM-03`).
 *
 * Wraps `conversationMachine` with row locks, optimistic `version` CAS,
 * `phoneVerified` enforcement, non-owner & bidirectional block checks,
 * `< 7d` `20/day` new-chat cap, and `60/min` message rate limit.
 */
export class ConversationService {
  private readonly repo: ConversationRepository;
  private readonly generateId: () => string;

  constructor(deps: ConversationServiceDeps) {
    this.repo = deps.repo;
    this.generateId = deps.generateId ?? defaultId;
  }

  public startOrGetConversation(
    input: StartConversationServiceInput,
    ctx: MachineContext,
  ): Promise<ConversationServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const listing = await tx.findListingContext(input.listingId);
      if (!listing) {
        throw DomainError.notFound(`Listing "${input.listingId}" not found`);
      }

      const existing = await tx.findConversationByListingAndBuyer(
        input.listingId,
        input.buyerId,
      );
      if (existing) {
        return {
          conversation: existing,
          message: null,
          created: false,
          events: [],
          effects: [],
        };
      }

      const hasActiveBlockEitherDirection = await tx.hasActiveBlockBetween(
        input.buyerId,
        listing.sellerId,
      );
      const dayAgo = new Date(ctx.now.getTime() - MS_PER_DAY);
      const newChatsStartedToday = await tx.countNewConversationsStartedSince(
        input.buyerId,
        dayAgo,
      );
      const minAgo = new Date(ctx.now.getTime() - MS_PER_MINUTE);
      const messagesSentInLastMinute =
        input.initialMessage !== undefined
          ? await tx.countMessagesSentSince(input.buyerId, minAgo)
          : undefined;

      const conversationId = input.id ?? this.generateId();
      const initialMessageId =
        input.initialMessage !== undefined
          ? input.initialMessage.messageId ?? this.generateId()
          : undefined;

      const transition = startConversation(
        {
          id: conversationId,
          listingId: input.listingId,
          listingSellerId: listing.sellerId,
          listingStatus: listing.status,
          buyerId: input.buyerId,
          newChatsStartedToday,
          hasActiveBlockEitherDirection,
          ...(input.initialMessage !== undefined && initialMessageId !== undefined
            ? {
                initialMessage: {
                  messageId: initialMessageId,
                  body: input.initialMessage.body,
                  ...(input.initialMessage.kind !== undefined
                    ? { kind: input.initialMessage.kind }
                    : {}),
                  ...(input.initialMessage.mediaId !== undefined
                    ? { mediaId: input.initialMessage.mediaId }
                    : {}),
                  ...(messagesSentInLastMinute !== undefined
                    ? { messagesSentInLastMinute }
                    : {}),
                },
              }
            : {}),
        },
        ctx,
      );

      let messageRecord: PersistedMessageRecord | null = null;
      const snapshotToCreate: ConversationSnapshot = {
        ...transition.state,
        lastMessageId: null,
      };
      let savedConversation = await tx.createConversation(snapshotToCreate);

      const insertMsgEffect = transition.effects.find((e) => e.kind === 'INSERT_MESSAGE');
      if (insertMsgEffect && insertMsgEffect.kind === 'INSERT_MESSAGE') {
        messageRecord = await tx.createMessage({
          id: insertMsgEffect.messageId,
          conversationId: savedConversation.id,
          senderId: insertMsgEffect.senderId,
          type: toDbMessageType(insertMsgEffect.messageKind),
          body: insertMsgEffect.body,
          mediaUrl: insertMsgEffect.mediaId ?? null,
          clientMsgId: input.initialMessage?.clientMsgId ?? null,
          createdAt: ctx.now,
        });
        const updated = await tx.updateConversationWithCas(
          savedConversation.id,
          savedConversation.version,
          { ...transition.state, lastMessageId: messageRecord.id },
        );
        if (updated) {
          savedConversation = updated;
        }
      }

      await tx.incrementListingChatsCount(input.listingId);

      return {
        conversation: savedConversation,
        message: messageRecord,
        created: true,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public sendMessage(
    input: SendMessageServiceInput,
    ctx: MachineContext,
  ): Promise<ConversationServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const conversation = await tx.findConversationForUpdate(input.conversationId);
      if (!conversation) {
        throw DomainError.notFound(`Conversation "${input.conversationId}" not found`);
      }

      if (
        input.expectedVersion !== undefined &&
        conversation.version !== input.expectedVersion
      ) {
        throw DomainError.conflict(
          `Conversation version conflict: expected ${input.expectedVersion}, found ${conversation.version}`,
        );
      }

      if (input.clientMsgId) {
        const duplicate = await tx.findMessageByClientMsgId(
          input.conversationId,
          input.clientMsgId,
        );
        if (duplicate) {
          return {
            conversation,
            message: duplicate,
            created: false,
            events: [],
            effects: [],
          };
        }
      }

      const listing = await tx.findListingContext(conversation.listingId);
      if (!listing) {
        throw DomainError.notFound(`Listing "${conversation.listingId}" not found`);
      }

      const senderId = ctx.actor?.userId ?? ctx.actorId ?? '';
      const hasExternalBlock = await tx.hasActiveBlockBetween(
        conversation.buyerId,
        conversation.sellerId,
      );
      const minAgo = new Date(ctx.now.getTime() - MS_PER_MINUTE);
      const messagesSentInLastMinute = await tx.countMessagesSentSince(senderId, minAgo);
      const messageId = input.messageId ?? this.generateId();

      const transition = transitionConversation(
        conversation,
        {
          type: 'SEND_MESSAGE',
          messageId,
          body: input.body,
          ...(input.messageKind !== undefined ? { messageKind: input.messageKind } : {}),
          ...(input.mediaId !== undefined ? { mediaId: input.mediaId } : {}),
          listingStatus: listing.status,
          messagesSentInLastMinute,
          hasExternalBlockEitherDirection: hasExternalBlock,
        },
        ctx,
      );

      const messageRecord = await tx.createMessage({
        id: messageId,
        conversationId: conversation.id,
        senderId,
        type: toDbMessageType(input.messageKind ?? 'TEXT'),
        body: input.body.trim(),
        mediaUrl: input.mediaUrl ?? input.mediaId ?? null,
        clientMsgId: input.clientMsgId ?? null,
        createdAt: ctx.now,
      });

      const savedConversation = await tx.updateConversationWithCas(
        conversation.id,
        conversation.version,
        transition.state,
      );
      if (!savedConversation) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating conversation ${conversation.id}`,
        );
      }

      return {
        conversation: savedConversation,
        message: messageRecord,
        created: true,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public markRead(
    conversationId: string,
    ctx: MachineContext,
  ): Promise<ConversationServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const conversation = await tx.findConversationForUpdate(conversationId);
      if (!conversation) {
        throw DomainError.notFound(`Conversation "${conversationId}" not found`);
      }
      const transition = transitionConversation(conversation, { type: 'MARK_READ' }, ctx);
      const saved = await tx.updateConversationWithCas(
        conversation.id,
        conversation.version,
        transition.state,
      );
      if (!saved) {
        throw DomainError.conflict(`Optimistic lock conflict updating conversation ${conversation.id}`);
      }
      return {
        conversation: saved,
        message: null,
        created: false,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }
}

export function createPrismaConversationRepository(
  prisma: PrismaClient,
): ConversationRepository {
  return {
    async runInTransaction<T>(fn: (tx: ConversationTx) => Promise<T>): Promise<T> {
      return prisma.$transaction(async (trx) => {
        const txAdapter: ConversationTx = {
          async findListingContext(listingId) {
            const row = await trx.listing.findUnique({
              where: { id: listingId },
              select: { id: true, sellerId: true, status: true },
            });
            return row;
          },

          async findConversationByListingAndBuyer(listingId, buyerId) {
            const row = await trx.conversation.findUnique({
              where: { listingId_buyerId: { listingId, buyerId } },
            });
            if (!row) return null;
            return {
              id: row.id,
              listingId: row.listingId,
              buyerId: row.buyerId,
              sellerId: row.sellerId,
              status: row.status,
              dealStage: row.dealStage,
              buyerArchived: row.buyerArchived,
              sellerArchived: row.sellerArchived,
              buyerMuted: row.buyerMuted,
              sellerMuted: row.sellerMuted,
              buyerUnreadCount: row.buyerUnreadCount,
              sellerUnreadCount: row.sellerUnreadCount,
              buyerLastReadAt: row.buyerLastReadAt,
              sellerLastReadAt: row.sellerLastReadAt,
              lastMessageId: row.lastMessageId,
              lastMessageAt: row.lastMessageAt,
              phoneRevealedToBuyer: row.phoneRevealedToBuyer,
              exactLocationRevealedToBuyer: row.exactLocationRevealedToBuyer,
              blockedByUserIds: row.status === 'BLOCKED' ? Object.freeze([]) : Object.freeze([]),
              createdAt: row.createdAt,
              version: row.version,
            };
          },

          async findConversationForUpdate(conversationId) {
            const row = await trx.conversation.findUnique({
              where: { id: conversationId },
            });
            if (!row) return null;
            const blocks = await trx.block.findMany({
              where: {
                OR: [
                  { blockerId: row.buyerId, blockedId: row.sellerId },
                  { blockerId: row.sellerId, blockedId: row.buyerId },
                ],
              },
              select: { blockerId: true },
            });
            return {
              id: row.id,
              listingId: row.listingId,
              buyerId: row.buyerId,
              sellerId: row.sellerId,
              status: row.status,
              dealStage: row.dealStage,
              buyerArchived: row.buyerArchived,
              sellerArchived: row.sellerArchived,
              buyerMuted: row.buyerMuted,
              sellerMuted: row.sellerMuted,
              buyerUnreadCount: row.buyerUnreadCount,
              sellerUnreadCount: row.sellerUnreadCount,
              buyerLastReadAt: row.buyerLastReadAt,
              sellerLastReadAt: row.sellerLastReadAt,
              lastMessageId: row.lastMessageId,
              lastMessageAt: row.lastMessageAt,
              phoneRevealedToBuyer: row.phoneRevealedToBuyer,
              exactLocationRevealedToBuyer: row.exactLocationRevealedToBuyer,
              blockedByUserIds: Object.freeze(blocks.map((b) => b.blockerId)),
              createdAt: row.createdAt,
              version: row.version,
            };
          },

          async hasActiveBlockBetween(userA, userB) {
            const count = await trx.block.count({
              where: {
                OR: [
                  { blockerId: userA, blockedId: userB },
                  { blockerId: userB, blockedId: userA },
                ],
              },
            });
            return count > 0;
          },

          countNewConversationsStartedSince(buyerId, since) {
            return trx.conversation.count({
              where: { buyerId, createdAt: { gte: since } },
            });
          },

          countMessagesSentSince(senderId, since) {
            return trx.message.count({
              where: { senderId, createdAt: { gte: since } },
            });
          },

          async findMessageByClientMsgId(conversationId, clientMsgId) {
            const row = await trx.message.findUnique({
              where: { conversationId_clientMsgId: { conversationId, clientMsgId } },
            });
            if (!row) return null;
            return {
              id: row.id,
              conversationId: row.conversationId,
              senderId: row.senderId,
              type: row.type,
              body: row.body,
              mediaUrl: row.mediaUrl,
              clientMsgId: row.clientMsgId,
              createdAt: row.createdAt,
            };
          },

          async createConversation(snapshot) {
            const row = await trx.conversation.create({
              data: {
                id: snapshot.id,
                listingId: snapshot.listingId,
                buyerId: snapshot.buyerId,
                sellerId: snapshot.sellerId,
                status: snapshot.status,
                dealStage: snapshot.dealStage,
                buyerArchived: snapshot.buyerArchived,
                sellerArchived: snapshot.sellerArchived,
                buyerMuted: snapshot.buyerMuted,
                sellerMuted: snapshot.sellerMuted,
                buyerUnreadCount: snapshot.buyerUnreadCount,
                sellerUnreadCount: snapshot.sellerUnreadCount,
                buyerLastReadAt: snapshot.buyerLastReadAt,
                sellerLastReadAt: snapshot.sellerLastReadAt,
                lastMessageId: snapshot.lastMessageId,
                lastMessageAt: snapshot.lastMessageAt,
                phoneRevealedToBuyer: snapshot.phoneRevealedToBuyer,
                exactLocationRevealedToBuyer: snapshot.exactLocationRevealedToBuyer,
                version: snapshot.version,
                createdAt: snapshot.createdAt,
              },
            });
            return { ...snapshot, id: row.id, version: row.version };
          },

          async updateConversationWithCas(conversationId, expectedVersion, next) {
            const res = await trx.conversation.updateMany({
              where: { id: conversationId, version: expectedVersion },
              data: {
                status: next.status,
                dealStage: next.dealStage,
                buyerArchived: next.buyerArchived,
                sellerArchived: next.sellerArchived,
                buyerMuted: next.buyerMuted,
                sellerMuted: next.sellerMuted,
                buyerUnreadCount: next.buyerUnreadCount,
                sellerUnreadCount: next.sellerUnreadCount,
                buyerLastReadAt: next.buyerLastReadAt,
                sellerLastReadAt: next.sellerLastReadAt,
                lastMessageId: next.lastMessageId,
                lastMessageAt: next.lastMessageAt,
                phoneRevealedToBuyer: next.phoneRevealedToBuyer,
                exactLocationRevealedToBuyer: next.exactLocationRevealedToBuyer,
                version: next.version,
              },
            });
            return res.count === 1 ? next : null;
          },

          async createMessage(record) {
            const row = await trx.message.create({
              data: {
                id: record.id,
                conversationId: record.conversationId,
                senderId: record.senderId,
                type: record.type,
                body: record.body,
                mediaUrl: record.mediaUrl,
                clientMsgId: record.clientMsgId,
                createdAt: record.createdAt,
              },
            });
            return {
              id: row.id,
              conversationId: row.conversationId,
              senderId: row.senderId,
              type: row.type,
              body: row.body,
              mediaUrl: row.mediaUrl,
              clientMsgId: row.clientMsgId,
              createdAt: row.createdAt,
            };
          },

          async incrementListingChatsCount(listingId) {
            await trx.listing.update({
              where: { id: listingId },
              data: { chatsCount: { increment: 1 } },
            });
          },
        };

        return fn(txAdapter);
      });
    },
  };
}
