import type { ListingStatus, NotificationType, OfferStatus } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent } from '../events/DomainEvent.js';
import {
  assertCounterTurnAllowed,
  assertNotSelfAccept,
  assertNotSelfOffer,
  assertOfferNotExpired,
  assertValidOfferAmount,
  computeOfferExpiresAt,
  isOfferExpired,
  OFFER_EXPIRY_HOURS,
  sanitizeExchangeNote,
  type OfferAmountBounds,
} from '../guards/offerGuards.js';
import {
  assertActiveUser,
  assertValidClock,
  createTransitionResult,
  type MachineContext,
  type TransitionResult,
} from './types.js';

export { OFFER_EXPIRY_HOURS };

export interface OfferSnapshot {
  readonly id: string;
  readonly listingId: string;
  readonly conversationId: string;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly proposerId: string;
  readonly parentOfferId: string | null;
  readonly amountInr: number;
  readonly exchangeNote: string | null;
  readonly status: OfferStatus;
  readonly round: number;
  readonly expiresAt: Date;
  readonly respondedAt: Date | null;
  readonly version: number;
}

export type OfferSideEffect =
  | { readonly kind: 'EMIT_SOCKET_OFFER_UPDATED'; readonly offerId: string; readonly conversationId: string; readonly status: OfferStatus }
  | { readonly kind: 'ENQUEUE_NOTIFICATION'; readonly userId: string; readonly notificationType: Extract<NotificationType, 'OFFER_RECEIVED' | 'OFFER_UPDATED'>; readonly offerId: string }
  | { readonly kind: 'ENQUEUE_OFFER_EXPIRE_JOB'; readonly offerId: string; readonly runAt: string }
  | { readonly kind: 'CANCEL_OFFER_EXPIRE_JOB'; readonly offerId: string }
  | { readonly kind: 'RESERVE_LISTING'; readonly listingId: string; readonly offerId: string }
  | { readonly kind: 'CANCEL_COMPETING_OFFERS'; readonly listingId: string; readonly acceptedOfferId: string }
  | {
      readonly kind: 'CREATE_COUNTER_OFFER';
      readonly counterOfferId: string;
      readonly parentOfferId: string;
      readonly listingId: string;
      readonly conversationId: string;
      readonly buyerId: string;
      readonly sellerId: string;
      readonly proposerId: string;
      readonly amountInr: number;
      readonly exchangeNote: string | null;
      readonly round: number;
      readonly expiresAt: string;
    };

export interface CreateOfferInput {
  readonly id: string;
  readonly listingId: string;
  readonly conversationId: string;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly listingStatus: ListingStatus;
  readonly amountInr: number;
  readonly exchangeNote?: string | null;
  readonly amountBounds?: OfferAmountBounds;
  readonly expiryHours?: number;
}

export type OfferCommand =
  | { readonly type: 'ACCEPT' }
  | { readonly type: 'DECLINE' }
  | {
      readonly type: 'COUNTER';
      readonly counterOfferId: string;
      readonly amountInr: number;
      readonly exchangeNote?: string | null;
      readonly amountBounds?: OfferAmountBounds;
      readonly expiryHours?: number;
    }
  | { readonly type: 'WITHDRAW' }
  | { readonly type: 'EXPIRE' };

function assertParticipant(
  offer: Pick<OfferSnapshot, 'buyerId' | 'sellerId'>,
  actorId: string,
): void {
  if (actorId !== offer.buyerId && actorId !== offer.sellerId) {
    throw DomainError.forbidden('Only offer participants can perform this action');
  }
}

function getCounterpartyId(offer: OfferSnapshot, actorId: string): string {
  return actorId === offer.buyerId ? offer.sellerId : offer.buyerId;
}

/**
 * Pure factory creating an initial `PENDING` offer (`10 §7`).
 */
export function createOffer(
  input: CreateOfferInput,
  ctx: MachineContext,
): TransitionResult<OfferSnapshot, OfferSideEffect> {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.buyerId) {
    throw DomainError.forbidden('Authenticated actor must match buyerId');
  }

  assertNotSelfOffer(input.buyerId, input.sellerId);

  if (input.listingStatus !== 'ACTIVE' && input.listingStatus !== 'RESERVED') {
    throw DomainError.offerNotAllowed(
      `Offers cannot be submitted on a listing in status ${input.listingStatus}`,
    );
  }

  assertValidOfferAmount(input.amountInr, input.amountBounds);
  const cleanNote = sanitizeExchangeNote(input.exchangeNote);
  const expiresAt = computeOfferExpiresAt(ctx.now, input.expiryHours ?? OFFER_EXPIRY_HOURS);

  const snapshot: OfferSnapshot = {
    id: input.id,
    listingId: input.listingId,
    conversationId: input.conversationId,
    buyerId: input.buyerId,
    sellerId: input.sellerId,
    proposerId: input.buyerId,
    parentOfferId: null,
    amountInr: input.amountInr,
    exchangeNote: cleanNote,
    status: 'PENDING',
    round: 1,
    expiresAt,
    respondedAt: null,
    version: 1,
  };

  const event = createDomainEvent(
    'OfferSubmitted',
    {
      offerId: snapshot.id,
      listingId: snapshot.listingId,
      conversationId: snapshot.conversationId,
      amountInr: snapshot.amountInr,
    },
    {
      now: ctx.now,
      aggregateType: 'Offer',
      aggregateId: snapshot.id,
      actorId: actor.userId,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: snapshot,
    events: [event],
    effects: [
      {
        kind: 'EMIT_SOCKET_OFFER_UPDATED',
        offerId: snapshot.id,
        conversationId: snapshot.conversationId,
        status: 'PENDING',
      },
      {
        kind: 'ENQUEUE_NOTIFICATION',
        userId: snapshot.sellerId,
        notificationType: 'OFFER_RECEIVED',
        offerId: snapshot.id,
      },
      {
        kind: 'ENQUEUE_OFFER_EXPIRE_JOB',
        offerId: snapshot.id,
        runAt: expiresAt.toISOString(),
      },
    ],
  });
}

/**
 * Pure state machine transitioning `OfferSnapshot`:
 * `PENDING -> ACCEPTED | DECLINED | COUNTERED | WITHDRAWN | EXPIRED`.
 */
export function transitionOffer(
  offer: OfferSnapshot,
  command: OfferCommand,
  ctx: MachineContext,
): TransitionResult<OfferSnapshot, OfferSideEffect> {
  assertValidClock(ctx.now);

  if (offer.status !== 'PENDING') {
    throw DomainError.invalidTransition(
      `Offer in status ${offer.status} cannot handle command ${command.type}`,
    );
  }

  switch (command.type) {
    case 'ACCEPT': {
      const actor = assertActiveUser(ctx);
      assertParticipant(offer, actor.userId);
      assertNotSelfAccept(actor.userId, offer.proposerId);
      assertOfferNotExpired(offer.expiresAt, ctx.now);

      const nextState: OfferSnapshot = {
        ...offer,
        status: 'ACCEPTED',
        respondedAt: ctx.now,
        version: offer.version + 1,
      };

      const event = createDomainEvent(
        'OfferAccepted',
        {
          offerId: offer.id,
          listingId: offer.listingId,
          conversationId: offer.conversationId,
        },
        {
          now: ctx.now,
          aggregateType: 'Offer',
          aggregateId: offer.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'CANCEL_OFFER_EXPIRE_JOB', offerId: offer.id },
          { kind: 'RESERVE_LISTING', listingId: offer.listingId, offerId: offer.id },
          { kind: 'CANCEL_COMPETING_OFFERS', listingId: offer.listingId, acceptedOfferId: offer.id },
          {
            kind: 'EMIT_SOCKET_OFFER_UPDATED',
            offerId: offer.id,
            conversationId: offer.conversationId,
            status: 'ACCEPTED',
          },
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: offer.proposerId,
            notificationType: 'OFFER_UPDATED',
            offerId: offer.id,
          },
        ],
      });
    }

    case 'DECLINE': {
      const actor = assertActiveUser(ctx);
      assertParticipant(offer, actor.userId);
      assertNotSelfAccept(actor.userId, offer.proposerId);
      assertOfferNotExpired(offer.expiresAt, ctx.now);

      const nextState: OfferSnapshot = {
        ...offer,
        status: 'DECLINED',
        respondedAt: ctx.now,
        version: offer.version + 1,
      };

      const event = createDomainEvent(
        'OfferDeclined',
        { offerId: offer.id, status: 'DECLINED' },
        {
          now: ctx.now,
          aggregateType: 'Offer',
          aggregateId: offer.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'CANCEL_OFFER_EXPIRE_JOB', offerId: offer.id },
          {
            kind: 'EMIT_SOCKET_OFFER_UPDATED',
            offerId: offer.id,
            conversationId: offer.conversationId,
            status: 'DECLINED',
          },
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: offer.proposerId,
            notificationType: 'OFFER_UPDATED',
            offerId: offer.id,
          },
        ],
      });
    }

    case 'COUNTER': {
      const actor = assertActiveUser(ctx);
      assertCounterTurnAllowed({
        actorId: actor.userId,
        lastProposerId: offer.proposerId,
        buyerId: offer.buyerId,
        sellerId: offer.sellerId,
      });
      assertOfferNotExpired(offer.expiresAt, ctx.now);
      assertValidOfferAmount(command.amountInr, command.amountBounds);
      const cleanNote = sanitizeExchangeNote(command.exchangeNote);
      const counterExpiresAt = computeOfferExpiresAt(
        ctx.now,
        command.expiryHours ?? OFFER_EXPIRY_HOURS,
      );

      const nextState: OfferSnapshot = {
        ...offer,
        status: 'COUNTERED',
        respondedAt: ctx.now,
        version: offer.version + 1,
      };

      const recipientId = getCounterpartyId(offer, actor.userId);
      const event = createDomainEvent(
        'OfferCountered',
        {
          offerId: command.counterOfferId,
          parentOfferId: offer.id,
          amountInr: command.amountInr,
        },
        {
          now: ctx.now,
          aggregateType: 'Offer',
          aggregateId: offer.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'CANCEL_OFFER_EXPIRE_JOB', offerId: offer.id },
          {
            kind: 'CREATE_COUNTER_OFFER',
            counterOfferId: command.counterOfferId,
            parentOfferId: offer.id,
            listingId: offer.listingId,
            conversationId: offer.conversationId,
            buyerId: offer.buyerId,
            sellerId: offer.sellerId,
            proposerId: actor.userId,
            amountInr: command.amountInr,
            exchangeNote: cleanNote,
            round: offer.round + 1,
            expiresAt: counterExpiresAt.toISOString(),
          },
          {
            kind: 'ENQUEUE_OFFER_EXPIRE_JOB',
            offerId: command.counterOfferId,
            runAt: counterExpiresAt.toISOString(),
          },
          {
            kind: 'EMIT_SOCKET_OFFER_UPDATED',
            offerId: offer.id,
            conversationId: offer.conversationId,
            status: 'COUNTERED',
          },
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: recipientId,
            notificationType: 'OFFER_RECEIVED',
            offerId: command.counterOfferId,
          },
        ],
      });
    }

    case 'WITHDRAW': {
      const actor = assertActiveUser(ctx);
      assertParticipant(offer, actor.userId);
      if (actor.userId !== offer.proposerId) {
        throw DomainError.forbidden('Only the offer proposer can withdraw this offer');
      }

      const nextState: OfferSnapshot = {
        ...offer,
        status: 'WITHDRAWN',
        respondedAt: ctx.now,
        version: offer.version + 1,
      };

      const event = createDomainEvent(
        'OfferWithdrawn',
        { offerId: offer.id },
        {
          now: ctx.now,
          aggregateType: 'Offer',
          aggregateId: offer.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'CANCEL_OFFER_EXPIRE_JOB', offerId: offer.id },
          {
            kind: 'EMIT_SOCKET_OFFER_UPDATED',
            offerId: offer.id,
            conversationId: offer.conversationId,
            status: 'WITHDRAWN',
          },
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: getCounterpartyId(offer, actor.userId),
            notificationType: 'OFFER_UPDATED',
            offerId: offer.id,
          },
        ],
      });
    }

    case 'EXPIRE': {
      if (!isOfferExpired(offer.expiresAt, ctx.now)) {
        throw DomainError.invalidTransition('Offer has not reached its expiration timestamp yet');
      }

      const nextState: OfferSnapshot = {
        ...offer,
        status: 'EXPIRED',
        respondedAt: ctx.now,
        version: offer.version + 1,
      };

      const event = createDomainEvent(
        'OfferExpired',
        { offerId: offer.id },
        {
          now: ctx.now,
          aggregateType: 'Offer',
          aggregateId: offer.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          {
            kind: 'EMIT_SOCKET_OFFER_UPDATED',
            offerId: offer.id,
            conversationId: offer.conversationId,
            status: 'EXPIRED',
          },
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: offer.proposerId,
            notificationType: 'OFFER_UPDATED',
            offerId: offer.id,
          },
        ],
      });
    }
  }
}
