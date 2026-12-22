import {
  RT_CLIENT_EVENTS,
  RT_SERVER_EVENTS,
  type RtAckResponse,
  RtClientTypingPayloadSchema,
  RtConversationJoinPayloadSchema,
  RtConversationLeavePayloadSchema,
  RtPresencePingPayloadSchema,
  RtReadAckPayloadSchema,
  rtConversationRoom,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import type { Socket } from 'socket.io';
import type { RedisLike } from '../plugins/redis.js';
import {
  PRESENCE_TTL_SEC,
  type RtAuthDeps,
  type RtSocketData,
  handleAuthRefresh,
  presenceRedisKey,
} from './auth-handshake.js';

export interface ConversationAccessResult {
  readonly allowed: boolean;
  readonly code?: 'FORBIDDEN' | 'NOT_FOUND';
  readonly reason?: string;
}

export interface ConversationAccessChecker {
  canAccessConversation(
    userId: string,
    conversationId: string,
  ): Promise<ConversationAccessResult>;
}

/**
 * Default Prisma participant + block authorization checker for
 * `conversation:join`, `typing`, and `read:ack`.
 */
export function createPrismaConversationAccessChecker(
  prisma: PrismaClient,
): ConversationAccessChecker {
  return {
    async canAccessConversation(userId, conversationId) {
      const conv = await prisma.conversation.findUnique({
        where: { id: conversationId },
        select: {
          id: true,
          buyerId: true,
          sellerId: true,
          status: true,
        },
      });

      if (!conv) {
        return {
          allowed: false,
          code: 'NOT_FOUND',
          reason: 'Conversation not found',
        };
      }

      const isParticipant = conv.buyerId === userId || conv.sellerId === userId;
      if (!isParticipant) {
        return {
          allowed: false,
          code: 'FORBIDDEN',
          reason: 'Not a participant in this conversation',
        };
      }

      if (conv.status === 'BLOCKED') {
        return {
          allowed: false,
          code: 'FORBIDDEN',
          reason: 'Conversation is blocked',
        };
      }

      const counterpartyId =
        conv.buyerId === userId ? conv.sellerId : conv.buyerId;
      const block = await prisma.block.findFirst({
        where: {
          OR: [
            { blockerId: userId, blockedId: counterpartyId },
            { blockerId: counterpartyId, blockedId: userId },
          ],
        },
        select: { blockerId: true },
      });

      if (block) {
        return {
          allowed: false,
          code: 'FORBIDDEN',
          reason: 'Blocked users cannot access this conversation',
        };
      }

      return { allowed: true };
    },
  };
}

export interface RoomHandlerDeps {
  readonly auth: RtAuthDeps;
  readonly accessChecker: ConversationAccessChecker;
  readonly redis?: RedisLike | undefined;
  readonly typingThrottleMs?: number | undefined;
  readonly typingAutoClearMs?: number | undefined;
  readonly presenceDbThrottleMs?: number | undefined;
  readonly onReadAck?:
    | ((input: {
        readonly userId: string;
        readonly conversationId: string;
        readonly lastReadMessageId: string;
      }) => Promise<void>)
    | undefined;
  readonly onPresenceUpdate?: ((userId: string) => Promise<void>) | undefined;
}

const DEFAULT_TYPING_THROTTLE_MS = 2_000;
const DEFAULT_TYPING_AUTO_CLEAR_MS = 5_000;
const DEFAULT_PRESENCE_DB_THROTTLE_MS = 60_000;

function invokeAck(
  ack: ((res: RtAckResponse) => void) | undefined,
  response: RtAckResponse,
): void {
  if (typeof ack === 'function') {
    ack(response);
  }
}

/**
 * Attaches all canonical client -> server Socket.IO `/rt` event handlers (`00 §9`, `04 §4.4`):
 * `conversation:join`, `conversation:leave`, `typing`, `read:ack`, `presence:ping`, `auth:refresh`.
 */
export function registerRtRoomHandlers(
  socket: Socket,
  deps: RoomHandlerDeps,
): void {
  const typingThrottleMs = deps.typingThrottleMs ?? DEFAULT_TYPING_THROTTLE_MS;
  const typingAutoClearMs =
    deps.typingAutoClearMs ?? DEFAULT_TYPING_AUTO_CLEAR_MS;
  const presenceDbThrottleMs =
    deps.presenceDbThrottleMs ?? DEFAULT_PRESENCE_DB_THROTTLE_MS;

  const lastTypingEmit = new Map<string, number>();
  const typingClearTimers = new Map<string, ReturnType<typeof setTimeout>>();
  let lastPresenceDbUpdateMs = 0;

  const clearTypingTimer = (conversationId: string): void => {
    const existing = typingClearTimers.get(conversationId);
    if (existing) {
      clearTimeout(existing);
      typingClearTimers.delete(conversationId);
    }
  };

  socket.on(
    RT_CLIENT_EVENTS.CONVERSATION_JOIN,
    async (rawPayload: unknown, ack?: (res: RtAckResponse) => void) => {
      const parsed = RtConversationJoinPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        invokeAck(ack, {
          ok: false,
          code: 'VALIDATION_ERROR',
          message: 'conversationId must be a valid UUID',
        });
        return;
      }

      const data = socket.data as RtSocketData;
      if (!data.userId) {
        invokeAck(ack, { ok: false, code: 'UNAUTHORIZED' });
        return;
      }

      const access = await deps.accessChecker.canAccessConversation(
        data.userId,
        parsed.data.conversationId,
      );
      if (!access.allowed) {
        invokeAck(ack, {
          ok: false,
          code: access.code ?? 'FORBIDDEN',
          message: access.reason ?? 'Access denied',
        });
        return;
      }

      await socket.join(rtConversationRoom(parsed.data.conversationId));
      invokeAck(ack, { ok: true });
    },
  );

  socket.on(
    RT_CLIENT_EVENTS.CONVERSATION_LEAVE,
    async (rawPayload: unknown, ack?: (res: RtAckResponse) => void) => {
      const parsed = RtConversationLeavePayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        invokeAck(ack, {
          ok: false,
          code: 'VALIDATION_ERROR',
          message: 'conversationId must be a valid UUID',
        });
        return;
      }

      const { conversationId } = parsed.data;
      const room = rtConversationRoom(conversationId);
      const data = socket.data as RtSocketData;

      if (typingClearTimers.has(conversationId) && data.userId) {
        clearTypingTimer(conversationId);
        socket.to(room).emit(RT_SERVER_EVENTS.TYPING, {
          conversationId,
          userId: data.userId,
          isTyping: false,
        });
      }

      await socket.leave(room);
      invokeAck(ack, { ok: true });
    },
  );

  socket.on(
    RT_CLIENT_EVENTS.TYPING,
    (rawPayload: unknown, ack?: (res: RtAckResponse) => void) => {
      const parsed = RtClientTypingPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        invokeAck(ack, {
          ok: false,
          code: 'VALIDATION_ERROR',
          message: 'Invalid typing payload',
        });
        return;
      }

      const data = socket.data as RtSocketData;
      if (!data.userId) {
        invokeAck(ack, { ok: false, code: 'UNAUTHORIZED' });
        return;
      }

      const { conversationId, isTyping } = parsed.data;
      const room = rtConversationRoom(conversationId);
      if (!socket.rooms.has(room)) {
        invokeAck(ack, {
          ok: false,
          code: 'FORBIDDEN',
          message: 'Must join conversation room before emitting typing events',
        });
        return;
      }

      const nowMs = Date.now();
      const prevMs = lastTypingEmit.get(conversationId) ?? 0;
      if (isTyping && nowMs - prevMs < typingThrottleMs) {
        invokeAck(ack, { ok: true });
        return;
      }

      lastTypingEmit.set(conversationId, nowMs);
      clearTypingTimer(conversationId);

      socket.to(room).emit(RT_SERVER_EVENTS.TYPING, {
        conversationId,
        userId: data.userId,
        isTyping,
      });

      if (isTyping) {
        const userId = data.userId;
        const timer = setTimeout(() => {
          typingClearTimers.delete(conversationId);
          socket.to(room).emit(RT_SERVER_EVENTS.TYPING, {
            conversationId,
            userId,
            isTyping: false,
          });
        }, typingAutoClearMs);
        timer.unref?.();
        typingClearTimers.set(conversationId, timer);
      }

      invokeAck(ack, { ok: true });
    },
  );

  socket.on(
    RT_CLIENT_EVENTS.READ_ACK,
    async (rawPayload: unknown, ack?: (res: RtAckResponse) => void) => {
      const parsed = RtReadAckPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        invokeAck(ack, {
          ok: false,
          code: 'VALIDATION_ERROR',
          message: 'Invalid read:ack payload',
        });
        return;
      }

      const data = socket.data as RtSocketData;
      if (!data.userId) {
        invokeAck(ack, { ok: false, code: 'UNAUTHORIZED' });
        return;
      }

      const { conversationId, lastReadMessageId } = parsed.data;
      const room = rtConversationRoom(conversationId);
      if (!socket.rooms.has(room)) {
        const access = await deps.accessChecker.canAccessConversation(
          data.userId,
          conversationId,
        );
        if (!access.allowed) {
          invokeAck(ack, {
            ok: false,
            code: access.code ?? 'FORBIDDEN',
            message: access.reason ?? 'Access denied',
          });
          return;
        }
      }

      if (deps.onReadAck) {
        try {
          await deps.onReadAck({
            userId: data.userId,
            conversationId,
            lastReadMessageId,
          });
        } catch {
          // Best-effort fast path; REST POST /v1/conversations/:id/read is authoritative
        }
      }

      socket.to(room).emit(RT_SERVER_EVENTS.MESSAGE_READ, {
        conversationId,
        userId: data.userId,
        lastReadMessageId,
        readAt: new Date().toISOString(),
      });

      invokeAck(ack, { ok: true });
    },
  );

  socket.on(
    RT_CLIENT_EVENTS.PRESENCE_PING,
    async (rawPayload: unknown, ack?: (res: RtAckResponse) => void) => {
      const parsed = RtPresencePingPayloadSchema.safeParse(rawPayload ?? {});
      if (!parsed.success) {
        invokeAck(ack, {
          ok: false,
          code: 'VALIDATION_ERROR',
          message: 'Invalid presence:ping payload',
        });
        return;
      }

      const data = socket.data as RtSocketData;
      if (!data.userId) {
        invokeAck(ack, { ok: false, code: 'UNAUTHORIZED' });
        return;
      }

      if (deps.redis) {
        try {
          await deps.redis.set(
            presenceRedisKey(data.userId),
            '1',
            'EX',
            PRESENCE_TTL_SEC,
          );
        } catch {
          // Non-fatal
        }
      }

      const nowMs = Date.now();
      if (
        deps.onPresenceUpdate &&
        nowMs - lastPresenceDbUpdateMs >= presenceDbThrottleMs
      ) {
        lastPresenceDbUpdateMs = nowMs;
        try {
          await deps.onPresenceUpdate(data.userId);
        } catch {
          // Non-fatal
        }
      }

      invokeAck(ack, { ok: true });
    },
  );

  socket.on(
    RT_CLIENT_EVENTS.AUTH_REFRESH,
    async (rawPayload: unknown, ack?: (res: RtAckResponse) => void) => {
      const res = await handleAuthRefresh(socket, rawPayload, deps.auth);
      invokeAck(ack, res);
    },
  );

  socket.on('disconnect', () => {
    for (const timer of typingClearTimers.values()) {
      clearTimeout(timer);
    }
    typingClearTimers.clear();
    lastTypingEmit.clear();
  });
}
