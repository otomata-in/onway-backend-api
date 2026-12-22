import {
  RT_SERVER_EVENTS,
  type RtAgentActionNewPayload,
  type RtAgentActionUpdatedPayload,
  type RtConversationUpdatedPayload,
  type RtListingStatusChangedPayload,
  type RtMessageAckPayload,
  type RtMessageNewPayload,
  type RtMessageReadPayload,
  type RtNotificationNewPayload,
  type RtOfferUpdatedPayload,
  type RtServerEventMap,
  type RtServerEventName,
  type RtTypingPayload,
  type RtVisitUpdatedPayload,
  parseRtServerPayload,
  rtConversationRoom,
  rtUserRoom,
} from '@sellox/contracts';

/**
 * Minimal emitter shape compatible with Socket.IO `Namespace` and test fakes.
 */
export interface RtEmitTarget {
  to(room: string | readonly string[]): {
    emit(event: string, payload: unknown): unknown;
  };
}

export interface Broadcaster {
  emitToRoom<K extends RtServerEventName>(
    room: string,
    event: K,
    payload: RtServerEventMap[K],
  ): void;
  messageNew(
    conversationId: string,
    recipientId: string,
    payload: RtMessageNewPayload,
  ): void;
  messageAck(senderId: string, payload: RtMessageAckPayload): void;
  messageRead(
    conversationId: string,
    counterpartyId: string,
    payload: RtMessageReadPayload,
  ): void;
  typing(conversationId: string, payload: RtTypingPayload): void;
  offerUpdated(
    conversationId: string,
    buyerId: string,
    sellerId: string,
    payload: RtOfferUpdatedPayload,
  ): void;
  visitUpdated(
    conversationId: string,
    buyerId: string,
    sellerId: string,
    payload: RtVisitUpdatedPayload,
  ): void;
  conversationUpdated(
    buyerId: string,
    sellerId: string,
    payload: RtConversationUpdatedPayload,
  ): void;
  notificationNew(userId: string, payload: RtNotificationNewPayload): void;
  agentActionNew(userId: string, payload: RtAgentActionNewPayload): void;
  agentActionUpdated(
    userId: string,
    payload: RtAgentActionUpdatedPayload,
  ): void;
  listingStatusChanged(
    sellerId: string,
    activeConversationIds: readonly string[],
    payload: RtListingStatusChangedPayload,
  ): void;
}

/**
 * Typed Socket.IO `/rt` broadcaster validating every outgoing payload against
 * canonical `@sellox/contracts` Zod schemas before emitting (`00 §9`, `04 §4.5`).
 */
export function createBroadcaster(namespace: RtEmitTarget): Broadcaster {
  const emitValidated = <K extends RtServerEventName>(
    rooms: readonly string[],
    event: K,
    payload: RtServerEventMap[K],
  ): void => {
    const validated = parseRtServerPayload(event, payload);
    const uniqueRooms = [...new Set(rooms)];
    if (uniqueRooms.length === 0) {
      return;
    }
    namespace.to(uniqueRooms).emit(event, validated);
  };

  return {
    emitToRoom(room, event, payload) {
      emitValidated([room], event, payload);
    },

    messageNew(conversationId, recipientId, payload) {
      emitValidated(
        [rtConversationRoom(conversationId), rtUserRoom(recipientId)],
        RT_SERVER_EVENTS.MESSAGE_NEW,
        payload,
      );
    },

    messageAck(senderId, payload) {
      emitValidated(
        [rtUserRoom(senderId)],
        RT_SERVER_EVENTS.MESSAGE_ACK,
        payload,
      );
    },

    messageRead(conversationId, counterpartyId, payload) {
      emitValidated(
        [rtConversationRoom(conversationId), rtUserRoom(counterpartyId)],
        RT_SERVER_EVENTS.MESSAGE_READ,
        payload,
      );
    },

    typing(conversationId, payload) {
      emitValidated(
        [rtConversationRoom(conversationId)],
        RT_SERVER_EVENTS.TYPING,
        payload,
      );
    },

    offerUpdated(conversationId, buyerId, sellerId, payload) {
      emitValidated(
        [
          rtConversationRoom(conversationId),
          rtUserRoom(buyerId),
          rtUserRoom(sellerId),
        ],
        RT_SERVER_EVENTS.OFFER_UPDATED,
        payload,
      );
    },

    visitUpdated(conversationId, buyerId, sellerId, payload) {
      emitValidated(
        [
          rtConversationRoom(conversationId),
          rtUserRoom(buyerId),
          rtUserRoom(sellerId),
        ],
        RT_SERVER_EVENTS.VISIT_UPDATED,
        payload,
      );
    },

    conversationUpdated(buyerId, sellerId, payload) {
      emitValidated(
        [rtUserRoom(buyerId), rtUserRoom(sellerId)],
        RT_SERVER_EVENTS.CONVERSATION_UPDATED,
        payload,
      );
    },

    notificationNew(userId, payload) {
      emitValidated(
        [rtUserRoom(userId)],
        RT_SERVER_EVENTS.NOTIFICATION_NEW,
        payload,
      );
    },

    agentActionNew(userId, payload) {
      emitValidated(
        [rtUserRoom(userId)],
        RT_SERVER_EVENTS.AGENT_ACTION_NEW,
        payload,
      );
    },

    agentActionUpdated(userId, payload) {
      emitValidated(
        [rtUserRoom(userId)],
        RT_SERVER_EVENTS.AGENT_ACTION_UPDATED,
        payload,
      );
    },

    listingStatusChanged(sellerId, activeConversationIds, payload) {
      const rooms = [
        rtUserRoom(sellerId),
        ...activeConversationIds.map((id) => rtConversationRoom(id)),
      ];
      emitValidated(rooms, RT_SERVER_EVENTS.LISTING_STATUS_CHANGED, payload);
    },
  };
}

