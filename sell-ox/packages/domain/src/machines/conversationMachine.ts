import { NEW_ACCOUNT_LIMITS, RATE_LIMITS } from '@sellox/config';
import type {
  ConversationStatus,
  DealStage,
  ListingStatus,
  MessageKind,
  NotificationType,
  UserStatus,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent, type DomainEvent } from '../events/DomainEvent.js';
import {
  assertActiveUser,
  assertValidClock,
  createTransitionResult,
  resolveActor,
  type MachineContext,
  type TransitionResult,
} from './types.js';

const MS_PER_DAY = 86_400_000;
const MAX_MESSAGE_BODY_LENGTH = 2_000;

export interface ConversationSnapshot {
  readonly id: string;
  readonly listingId: string;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly status: ConversationStatus;
  readonly dealStage: DealStage;
  readonly buyerArchived: boolean;
  readonly sellerArchived: boolean;
  readonly buyerMuted: boolean;
  readonly sellerMuted: boolean;
  readonly buyerUnreadCount: number;
  readonly sellerUnreadCount: number;
  readonly buyerLastReadAt: Date | null;
  readonly sellerLastReadAt: Date | null;
  readonly lastMessageId: string | null;
  readonly lastMessageAt: Date | null;
  readonly phoneRevealedToBuyer: boolean;
  readonly exactLocationRevealedToBuyer: boolean;
  /** User IDs currently maintaining an active block between `buyerId` and `sellerId`. */
  readonly blockedByUserIds: readonly string[];
  readonly createdAt: Date;
  readonly version: number;
}

export type ConversationSideEffect =
  | { readonly kind: 'INSERT_MESSAGE'; readonly conversationId: string; readonly messageId: string; readonly senderId: string; readonly messageKind: MessageKind; readonly body: string; readonly mediaId?: string }
  | { readonly kind: 'INCREMENT_LISTING_CHATS_COUNT'; readonly listingId: string }
  | { readonly kind: 'EMIT_SOCKET_CONVERSATION_UPDATED'; readonly conversationId: string }
  | { readonly kind: 'EMIT_SOCKET_MESSAGE_NEW'; readonly conversationId: string; readonly messageId: string }
  | { readonly kind: 'ENQUEUE_CHAT_RISK_SCAN'; readonly conversationId: string; readonly messageId: string; readonly senderId: string }
  | { readonly kind: 'ENQUEUE_NOTIFICATION'; readonly userId: string; readonly notificationType: Extract<NotificationType, 'NEW_MESSAGE'>; readonly collapseKey: string }
  | { readonly kind: 'CANCEL_PENDING_OFFERS'; readonly conversationId: string }
  | { readonly kind: 'CANCEL_OPEN_VISITS'; readonly conversationId: string }
  | { readonly kind: 'FORCE_LEAVE_SOCKET_ROOM'; readonly conversationId: string };

export interface StartConversationInput {
  readonly id: string;
  readonly listingId: string;
  readonly listingSellerId: string;
  readonly listingStatus: ListingStatus;
  readonly buyerId: string;
  readonly newChatsStartedToday?: number;
  readonly hasActiveBlockEitherDirection?: boolean;
  readonly initialMessage?: {
    readonly messageId: string;
    readonly body: string;
    readonly kind?: Extract<MessageKind, 'TEXT' | 'IMAGE'>;
    readonly mediaId?: string;
    readonly messagesSentInLastMinute?: number;
  };
}

export type ConversationCommand =
  | {
      readonly type: 'SEND_MESSAGE';
      readonly messageId: string;
      readonly body: string;
      readonly messageKind?: MessageKind;
      readonly mediaId?: string;
      readonly listingStatus: ListingStatus;
      readonly messagesSentInLastMinute?: number;
      readonly hasExternalBlockEitherDirection?: boolean;
    }
  | {
      readonly type: 'MARK_READ';
    }
  | {
      readonly type: 'SET_ARCHIVE';
      readonly archived: boolean;
    }
  | {
      readonly type: 'SET_MUTE';
      readonly muted: boolean;
    }
  | {
      readonly type: 'BLOCK';
      readonly blockerId?: string;
    }
  | {
      readonly type: 'UNBLOCK';
      readonly unblockerId?: string;
      readonly listingStatus: ListingStatus;
      readonly counterpartyStatus?: UserStatus;
      readonly reverseBlockActive?: boolean;
    }
  | {
      readonly type: 'ADVANCE_DEAL_STAGE';
      readonly targetStage: DealStage;
    }
  | {
      readonly type: 'SET_EXACT_LOCATION_REVEAL';
      readonly revealed: boolean;
    };

const ALLOWED_DEAL_STAGE_TRANSITIONS: Readonly<Record<DealStage, readonly DealStage[]>> =
  Object.freeze({
    ENQUIRY: ['NEGOTIATING', 'VISIT_SCHEDULED', 'COMPLETED', 'CANCELLED'],
    NEGOTIATING: ['AGREED', 'VISIT_SCHEDULED', 'COMPLETED', 'CANCELLED'],
    AGREED: ['VISIT_SCHEDULED', 'COMPLETED', 'CANCELLED'],
    VISIT_SCHEDULED: ['AGREED', 'COMPLETED', 'CANCELLED'],
    COMPLETED: [],
    CANCELLED: ['NEGOTIATING'],
  });

/**
 * Pure guard checking whether `fromStage -> toStage` is a valid `DealStage` progression (`10 §9.2`).
 */
export function isValidDealStageTransition(fromStage: DealStage, toStage: DealStage): boolean {
  if (fromStage === toStage) {
    return true;
  }
  return ALLOWED_DEAL_STAGE_TRANSITIONS[fromStage].includes(toStage);
}

/**
 * Pure guard enforcing `60 msg/min` chat message rate limit (`00 §14`).
 */
export function assertChatMessageRateAllowed(messagesSentInLastMinute: number): void {
  if (messagesSentInLastMinute >= RATE_LIMITS.CHAT_MSG_PER_MIN) {
    throw DomainError.rateLimited(
      `Chat rate limit exceeded (${RATE_LIMITS.CHAT_MSG_PER_MIN} messages/minute)`,
    );
  }
}

/**
 * Pure guard enforcing new-account `< 7d` chat initiation cap (`20/day` per `00 §14`).
 */
export function assertNewAccountChatInitiationAllowed(params: {
  readonly accountCreatedAt?: Date;
  readonly now: Date;
  readonly newChatsStartedToday?: number;
}): void {
  assertValidClock(params.now);
  if (
    params.accountCreatedAt === undefined ||
    params.newChatsStartedToday === undefined
  ) {
    return;
  }

  assertValidClock(params.accountCreatedAt);
  const ageMs = params.now.getTime() - params.accountCreatedAt.getTime();
  const gateMs = NEW_ACCOUNT_LIMITS.NEW_CHAT_AGE_GATE_DAYS * MS_PER_DAY;
  if (
    ageMs < gateMs &&
    params.newChatsStartedToday >= NEW_ACCOUNT_LIMITS.FIRST_7D_NEW_CHATS_PER_DAY
  ) {
    throw DomainError.quotaExceeded(
      `New accounts (< ${NEW_ACCOUNT_LIMITS.NEW_CHAT_AGE_GATE_DAYS} days) can start at most ${NEW_ACCOUNT_LIMITS.FIRST_7D_NEW_CHATS_PER_DAY} new conversations per day`,
    );
  }
}

function assertParticipant(
  conv: Pick<ConversationSnapshot, 'buyerId' | 'sellerId'>,
  ctx: MachineContext,
): { readonly userId: string; readonly isBuyer: boolean } {
  const actor = assertActiveUser(ctx);
  if (actor.userId !== conv.buyerId && actor.userId !== conv.sellerId) {
    throw DomainError.forbidden('Only conversation participants can access this thread');
  }
  return {
    userId: actor.userId,
    isBuyer: actor.userId === conv.buyerId,
  };
}

function validateMessageContent(body: string, kind: MessageKind, mediaId?: string): string {
  const trimmed = body.trim();
  if (kind === 'IMAGE') {
    if (!mediaId || mediaId.trim().length === 0) {
      throw DomainError.validation('IMAGE message requires a valid mediaId', [
        { field: 'mediaId', issue: 'required', message: 'mediaId is required for IMAGE messages' },
      ]);
    }
    if (trimmed.length > MAX_MESSAGE_BODY_LENGTH) {
      throw DomainError.validation(`Message caption exceeds ${MAX_MESSAGE_BODY_LENGTH} characters`);
    }
    return trimmed;
  }

  if (trimmed.length === 0) {
    throw DomainError.validation('Message body must not be empty', [
      { field: 'body', issue: 'required', message: 'Message text cannot be empty' },
    ]);
  }
  if (trimmed.length > MAX_MESSAGE_BODY_LENGTH) {
    throw DomainError.validation(
      `Message body must be at most ${MAX_MESSAGE_BODY_LENGTH} characters`,
      [{ field: 'body', issue: 'too_long', message: 'Message exceeds 2,000 characters' }],
    );
  }
  return trimmed;
}

/**
 * Pure factory starting a new buyer–seller `Conversation` (`10 §9.3–9.4`).
 *
 * Enforces:
 * - Active buyer with `phoneVerified === true`
 * - Non-self chat (`buyerId !== listingSellerId`)
 * - No active block in either direction
 * - Listing must be `ACTIVE` or `RESERVED` (new threads on `SOLD`/`EXPIRED`/`REMOVED` throw `409 CONFLICT`)
 * - `20/day` cap for accounts `< 7 days` old (`00 §14`)
 */
export function startConversation(
  input: StartConversationInput,
  ctx: MachineContext,
): TransitionResult<ConversationSnapshot, ConversationSideEffect> {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.buyerId) {
    throw DomainError.forbidden('Authenticated actor must match buyerId');
  }

  if (!actor.phoneVerified) {
    throw DomainError.forbidden('Phone OTP verification is required before starting chats');
  }

  if (input.buyerId === input.listingSellerId) {
    throw DomainError.forbidden('Sellers cannot start a conversation on their own listing');
  }

  if (input.hasActiveBlockEitherDirection) {
    throw DomainError.forbidden('Cannot start conversation due to an active user block');
  }

  if (input.listingStatus !== 'ACTIVE' && input.listingStatus !== 'RESERVED') {
    throw DomainError.conflict(
      `New conversations cannot be started on a listing in status ${input.listingStatus}`,
    );
  }

  assertNewAccountChatInitiationAllowed({
    ...(actor.accountCreatedAt !== undefined
      ? { accountCreatedAt: actor.accountCreatedAt }
      : {}),
    now: ctx.now,
    ...(input.newChatsStartedToday !== undefined
      ? { newChatsStartedToday: input.newChatsStartedToday }
      : {}),
  });

  const events: DomainEvent[] = [
    createDomainEvent(
      'ConversationStarted',
      {
        conversationId: input.id,
        listingId: input.listingId,
      },
      {
        now: ctx.now,
        aggregateType: 'Conversation',
        aggregateId: input.id,
        actorId: actor.userId,
        ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
      },
    ),
  ];

  const effects: ConversationSideEffect[] = [
    { kind: 'INCREMENT_LISTING_CHATS_COUNT', listingId: input.listingId },
    { kind: 'EMIT_SOCKET_CONVERSATION_UPDATED', conversationId: input.id },
  ];

  let lastMessageId: string | null = null;
  let lastMessageAt: Date | null = null;
  let sellerUnreadCount = 0;

  if (input.initialMessage !== undefined) {
    if (input.initialMessage.messagesSentInLastMinute !== undefined) {
      assertChatMessageRateAllowed(input.initialMessage.messagesSentInLastMinute);
    }
    const msgKind: MessageKind = input.initialMessage.kind ?? 'TEXT';
    const cleanBody = validateMessageContent(
      input.initialMessage.body,
      msgKind,
      input.initialMessage.mediaId,
    );

    lastMessageId = input.initialMessage.messageId;
    lastMessageAt = ctx.now;
    sellerUnreadCount = 1;

    events.push(
      createDomainEvent(
        'MessageSent',
        {
          messageId: input.initialMessage.messageId,
          conversationId: input.id,
        },
        {
          now: ctx.now,
          aggregateType: 'Conversation',
          aggregateId: input.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      ),
    );

    effects.push(
      {
        kind: 'INSERT_MESSAGE',
        conversationId: input.id,
        messageId: input.initialMessage.messageId,
        senderId: actor.userId,
        messageKind: msgKind,
        body: cleanBody,
        ...(input.initialMessage.mediaId !== undefined
          ? { mediaId: input.initialMessage.mediaId }
          : {}),
      },
      {
        kind: 'EMIT_SOCKET_MESSAGE_NEW',
        conversationId: input.id,
        messageId: input.initialMessage.messageId,
      },
      {
        kind: 'ENQUEUE_CHAT_RISK_SCAN',
        conversationId: input.id,
        messageId: input.initialMessage.messageId,
        senderId: actor.userId,
      },
      {
        kind: 'ENQUEUE_NOTIFICATION',
        userId: input.listingSellerId,
        notificationType: 'NEW_MESSAGE',
        collapseKey: `chat_${input.id}`,
      },
    );
  }

  const snapshot: ConversationSnapshot = {
    id: input.id,
    listingId: input.listingId,
    buyerId: input.buyerId,
    sellerId: input.listingSellerId,
    status: 'OPEN',
    dealStage: 'ENQUIRY',
    buyerArchived: false,
    sellerArchived: false,
    buyerMuted: false,
    sellerMuted: false,
    buyerUnreadCount: 0,
    sellerUnreadCount,
    buyerLastReadAt: ctx.now,
    sellerLastReadAt: null,
    lastMessageId,
    lastMessageAt,
    phoneRevealedToBuyer: false,
    exactLocationRevealedToBuyer: false,
    blockedByUserIds: Object.freeze([]),
    createdAt: ctx.now,
    version: 1,
  };

  return createTransitionResult({
    state: snapshot,
    events,
    effects,
  });
}

/**
 * Pure state machine transitioning `ConversationSnapshot` (`10 §9.2–9.4`).
 */
export function transitionConversation(
  conversation: ConversationSnapshot,
  command: ConversationCommand,
  ctx: MachineContext,
): TransitionResult<ConversationSnapshot, ConversationSideEffect> {
  assertValidClock(ctx.now);

  switch (command.type) {
    case 'SEND_MESSAGE': {
      const actor = assertActiveUser(ctx);
      const { userId, isBuyer } = assertParticipant(conversation, ctx);

      if (!actor.phoneVerified) {
        throw DomainError.forbidden('Phone OTP verification is required to send messages');
      }

      if (
        conversation.status === 'BLOCKED' ||
        conversation.blockedByUserIds.length > 0 ||
        command.hasExternalBlockEitherDirection
      ) {
        throw DomainError.forbidden('Conversation is blocked');
      }

      // Post-SOLD chat rule (`10 §9.4`): existing threads on SOLD listings remain writable for
      // handover coordination, whereas REMOVED listings reject new messages.
      if (command.listingStatus === 'REMOVED') {
        throw DomainError.invalidTransition(
          'Messages cannot be sent on a REMOVED listing',
        );
      }

      if (command.messagesSentInLastMinute !== undefined) {
        assertChatMessageRateAllowed(command.messagesSentInLastMinute);
      }

      const msgKind: MessageKind = command.messageKind ?? 'TEXT';
      const cleanBody = validateMessageContent(command.body, msgKind, command.mediaId);

      const recipientId = isBuyer ? conversation.sellerId : conversation.buyerId;
      const recipientMuted = isBuyer ? conversation.sellerMuted : conversation.buyerMuted;

      const nextState: ConversationSnapshot = {
        ...conversation,
        status: 'OPEN',
        buyerArchived: isBuyer ? false : false,
        sellerArchived: false,
        buyerUnreadCount: isBuyer
          ? conversation.buyerUnreadCount
          : conversation.buyerUnreadCount + 1,
        sellerUnreadCount: isBuyer
          ? conversation.sellerUnreadCount + 1
          : conversation.sellerUnreadCount,
        lastMessageId: command.messageId,
        lastMessageAt: ctx.now,
        version: conversation.version + 1,
      };

      const event = createDomainEvent(
        'MessageSent',
        {
          messageId: command.messageId,
          conversationId: conversation.id,
        },
        {
          now: ctx.now,
          aggregateType: 'Conversation',
          aggregateId: conversation.id,
          actorId: userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      const effects: ConversationSideEffect[] = [
        {
          kind: 'INSERT_MESSAGE',
          conversationId: conversation.id,
          messageId: command.messageId,
          senderId: userId,
          messageKind: msgKind,
          body: cleanBody,
          ...(command.mediaId !== undefined ? { mediaId: command.mediaId } : {}),
        },
        {
          kind: 'EMIT_SOCKET_MESSAGE_NEW',
          conversationId: conversation.id,
          messageId: command.messageId,
        },
        {
          kind: 'EMIT_SOCKET_CONVERSATION_UPDATED',
          conversationId: conversation.id,
        },
        {
          kind: 'ENQUEUE_CHAT_RISK_SCAN',
          conversationId: conversation.id,
          messageId: command.messageId,
          senderId: userId,
        },
      ];

      if (!recipientMuted) {
        effects.push({
          kind: 'ENQUEUE_NOTIFICATION',
          userId: recipientId,
          notificationType: 'NEW_MESSAGE',
          collapseKey: `chat_${conversation.id}`,
        });
      }

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'MARK_READ': {
      const { isBuyer } = assertParticipant(conversation, ctx);

      const nextState: ConversationSnapshot = {
        ...conversation,
        buyerUnreadCount: isBuyer ? 0 : conversation.buyerUnreadCount,
        sellerUnreadCount: isBuyer ? conversation.sellerUnreadCount : 0,
        buyerLastReadAt: isBuyer ? ctx.now : conversation.buyerLastReadAt,
        sellerLastReadAt: isBuyer ? conversation.sellerLastReadAt : ctx.now,
        version: conversation.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'SET_ARCHIVE': {
      if (conversation.status === 'BLOCKED') {
        throw DomainError.invalidTransition('Cannot change archive state on a BLOCKED conversation');
      }

      const { isBuyer } = assertParticipant(conversation, ctx);
      const nextBuyerArchived = isBuyer ? command.archived : conversation.buyerArchived;
      const nextSellerArchived = isBuyer ? conversation.sellerArchived : command.archived;
      const nextStatus: ConversationStatus =
        nextBuyerArchived && nextSellerArchived ? 'ARCHIVED' : 'OPEN';

      const nextState: ConversationSnapshot = {
        ...conversation,
        status: nextStatus,
        buyerArchived: nextBuyerArchived,
        sellerArchived: nextSellerArchived,
        version: conversation.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [{ kind: 'EMIT_SOCKET_CONVERSATION_UPDATED', conversationId: conversation.id }],
      });
    }

    case 'SET_MUTE': {
      const { isBuyer } = assertParticipant(conversation, ctx);

      const nextState: ConversationSnapshot = {
        ...conversation,
        buyerMuted: isBuyer ? command.muted : conversation.buyerMuted,
        sellerMuted: isBuyer ? conversation.sellerMuted : command.muted,
        version: conversation.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'BLOCK': {
      const actor = resolveActor(ctx);
      let blockerUserId: string;

      if (actor.kind === 'SYSTEM_WORKER') {
        blockerUserId = command.blockerId ?? conversation.sellerId;
      } else {
        const participant = assertParticipant(conversation, ctx);
        blockerUserId = participant.userId;
      }

      const nextBlockedBy = conversation.blockedByUserIds.includes(blockerUserId)
        ? [...conversation.blockedByUserIds]
        : [...conversation.blockedByUserIds, blockerUserId];

      const nextDealStage: DealStage =
        conversation.dealStage === 'COMPLETED' ? 'COMPLETED' : 'CANCELLED';

      const nextState: ConversationSnapshot = {
        ...conversation,
        status: 'BLOCKED',
        dealStage: nextDealStage,
        phoneRevealedToBuyer: false,
        exactLocationRevealedToBuyer: false,
        blockedByUserIds: Object.freeze(nextBlockedBy),
        version: conversation.version + 1,
      };

      const event = createDomainEvent(
        'ConversationBlocked',
        { conversationId: conversation.id },
        {
          now: ctx.now,
          aggregateType: 'Conversation',
          aggregateId: conversation.id,
          ...(actor.userId !== undefined ? { actorId: actor.userId } : {}),
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'CANCEL_PENDING_OFFERS', conversationId: conversation.id },
          { kind: 'CANCEL_OPEN_VISITS', conversationId: conversation.id },
          { kind: 'FORCE_LEAVE_SOCKET_ROOM', conversationId: conversation.id },
          { kind: 'EMIT_SOCKET_CONVERSATION_UPDATED', conversationId: conversation.id },
        ],
      });
    }

    case 'UNBLOCK': {
      const { userId } = assertParticipant(conversation, ctx);
      const targetUnblocker = command.unblockerId ?? userId;
      if (targetUnblocker !== userId) {
        throw DomainError.forbidden('Participants can only remove blocks they initiated');
      }

      if (conversation.status !== 'BLOCKED') {
        throw DomainError.invalidTransition('Conversation is not currently BLOCKED');
      }

      if (!conversation.blockedByUserIds.includes(userId)) {
        throw DomainError.forbidden('Only the blocking participant can unblock this conversation');
      }

      if (command.counterpartyStatus !== undefined && command.counterpartyStatus !== 'ACTIVE') {
        throw DomainError.invalidTransition(
          `Cannot restore conversation while counterparty is ${command.counterpartyStatus}`,
        );
      }

      const remainingBlockers = conversation.blockedByUserIds.filter((id) => id !== userId);
      const stillBlocked =
        remainingBlockers.length > 0 || Boolean(command.reverseBlockActive);

      let nextStatus: ConversationStatus;
      if (stillBlocked) {
        nextStatus = 'BLOCKED';
      } else if (
        command.listingStatus === 'ACTIVE' ||
        command.listingStatus === 'RESERVED'
      ) {
        nextStatus = 'OPEN';
      } else {
        nextStatus = 'ARCHIVED';
      }

      const nextState: ConversationSnapshot = {
        ...conversation,
        status: nextStatus,
        blockedByUserIds: Object.freeze(remainingBlockers),
        version: conversation.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [{ kind: 'EMIT_SOCKET_CONVERSATION_UPDATED', conversationId: conversation.id }],
      });
    }

    case 'ADVANCE_DEAL_STAGE': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        assertParticipant(conversation, ctx);
      }

      if (conversation.status === 'BLOCKED' && command.targetStage !== 'CANCELLED') {
        throw DomainError.invalidTransition('Cannot advance deal stage on a BLOCKED conversation');
      }

      if (!isValidDealStageTransition(conversation.dealStage, command.targetStage)) {
        throw DomainError.invalidTransition(
          `Invalid DealStage transition from ${conversation.dealStage} to ${command.targetStage}`,
        );
      }

      const nextState: ConversationSnapshot = {
        ...conversation,
        dealStage: command.targetStage,
        ...(command.targetStage === 'CANCELLED'
          ? { exactLocationRevealedToBuyer: false }
          : {}),
        version: conversation.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [{ kind: 'EMIT_SOCKET_CONVERSATION_UPDATED', conversationId: conversation.id }],
      });
    }

    case 'SET_EXACT_LOCATION_REVEAL': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        const { isBuyer } = assertParticipant(conversation, ctx);
        if (command.revealed && isBuyer) {
          throw DomainError.forbidden('Only the seller can reveal exact pickup coordinates');
        }
      }

      if (command.revealed && conversation.status === 'BLOCKED') {
        throw DomainError.invalidTransition(
          'Cannot reveal exact location on a BLOCKED conversation',
        );
      }

      const nextState: ConversationSnapshot = {
        ...conversation,
        exactLocationRevealedToBuyer: command.revealed,
        version: conversation.version + 1,
      };

      const events: DomainEvent[] = command.revealed
        ? [
            createDomainEvent(
              'DealLocationRevealed',
              {
                listingId: conversation.listingId,
                conversationId: conversation.id,
              },
              {
                now: ctx.now,
                aggregateType: 'Conversation',
                aggregateId: conversation.id,
                ...(actor.userId !== undefined ? { actorId: actor.userId } : {}),
                ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
              },
            ),
          ]
        : [];

      return createTransitionResult({
        state: nextState,
        events,
        effects: [{ kind: 'EMIT_SOCKET_CONVERSATION_UPDATED', conversationId: conversation.id }],
      });
    }
  }
}

/**
 * Pure bidirectional block cascade helper (`01 US-18.01`, `10 §9.3`):
 * Transitions every shared conversation between `(userA, userB)` (in either buyer/seller direction)
 * to `ConversationStatus = BLOCKED`, scrubbing phone/location reveals and cancelling active deals.
 */
export function cascadeBlockAcrossConversations(
  conversations: readonly ConversationSnapshot[],
  blockerId: string,
  blockedId: string,
  ctx: MachineContext,
): ReadonlyArray<TransitionResult<ConversationSnapshot, ConversationSideEffect>> {
  assertValidClock(ctx.now);
  if (blockerId === blockedId) {
    throw DomainError.validation('Users cannot block themselves', [
      { field: 'blockedId', issue: 'self_block', message: 'Cannot block your own account' },
    ]);
  }

  const results: Array<TransitionResult<ConversationSnapshot, ConversationSideEffect>> = [];

  for (const conv of conversations) {
    const matchesPair =
      (conv.buyerId === blockerId && conv.sellerId === blockedId) ||
      (conv.buyerId === blockedId && conv.sellerId === blockerId);

    if (!matchesPair) {
      continue;
    }

    results.push(
      transitionConversation(
        conv,
        { type: 'BLOCK', blockerId },
        {
          ...ctx,
          actor: {
            kind: 'USER',
            userId: blockerId,
            userStatus: 'ACTIVE',
          },
        },
      ),
    );
  }

  return Object.freeze(results);
}

