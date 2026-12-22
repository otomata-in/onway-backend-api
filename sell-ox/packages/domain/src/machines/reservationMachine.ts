import type { ListingStatus } from '@sellox/contracts';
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

const MS_PER_HOUR = 3_600_000;

/** Canonical compliance error issue code for Phase 4 protected reservations (`00 D-17`, `01 OQ-7`). */
export const RESERVATIONS_COMPLIANCE_NOT_APPROVED =
  'RESERVATIONS_COMPLIANCE_NOT_APPROVED' as const;

/** Minimum allowed reservation token hold amount in whole INR (`₹100`). */
export const MIN_RESERVATION_TOKEN_INR = 100;

/** Absolute cap on reservation token hold amount in whole INR (`₹25,000`). */
export const MAX_RESERVATION_TOKEN_INR = 25_000;

/** Maximum token hold fraction of listing price (`5%`). */
export const MAX_RESERVATION_LISTING_PRICE_RATIO = 0.05;

/** Canonical hold expiry window in hours (`72h`). */
export const RESERVATION_HOLD_WINDOW_HOURS = 72;

/** Canonical hold expiry window in milliseconds (`72h`). */
export const RESERVATION_HOLD_WINDOW_MS = RESERVATION_HOLD_WINDOW_HOURS * MS_PER_HOUR;

export const RESERVATION_STATUSES = [
  'PENDING_CAPTURE',
  'HELD',
  'RELEASED_TO_SELLER',
  'REFUNDED_TO_BUYER',
  'EXPIRED',
  'CANCELLED',
] as const;

export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export interface ReservationSnapshot {
  readonly id: string;
  readonly listingId: string;
  readonly conversationId: string | null;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly listingPriceInr: number;
  readonly amountInr: number;
  readonly status: ReservationStatus;
  readonly providerPaymentId: string | null;
  readonly captureEventId: string | null;
  readonly buyerReleaseApproved: boolean;
  readonly sellerReleaseApproved: boolean;
  readonly refundIssued: boolean;
  readonly refundReason: string | null;
  readonly cancellationReason: string | null;
  readonly capturedAt: Date | null;
  readonly holdExpiresAt: Date;
  readonly settledAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly version: number;
}

export type ReservationSideEffect =
  | {
      readonly kind: 'LOCK_LISTING_RESERVATION';
      readonly listingId: string;
      readonly reservationId: string;
      readonly holdExpiresAt: string;
    }
  | {
      readonly kind: 'UNLOCK_LISTING_RESERVATION';
      readonly listingId: string;
      readonly reservationId: string;
      readonly markListingSold: boolean;
    }
  | {
      readonly kind: 'DISBURSE_PAYOUT_TO_SELLER';
      readonly reservationId: string;
      readonly listingId: string;
      readonly sellerId: string;
      readonly amountInr: number;
    }
  | {
      readonly kind: 'ISSUE_BUYER_REFUND';
      readonly reservationId: string;
      readonly listingId: string;
      readonly buyerId: string;
      readonly amountInr: number;
      readonly reason: string;
    }
  | {
      readonly kind: 'SCHEDULE_RESERVATION_EXPIRY';
      readonly reservationId: string;
      readonly runAt: string;
    };

export interface CreateReservationInput {
  readonly id: string;
  readonly listingId: string;
  readonly conversationId?: string | null;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly listingStatus: ListingStatus;
  readonly listingPriceInr: number;
  readonly amountInr: number;
  readonly complianceApproved?: boolean;
  readonly hasActiveReservationOnListing?: boolean;
  readonly holdWindowHours?: number;
}

export type ReservationCommand =
  | {
      readonly type: 'CAPTURE_PAYMENT';
      readonly providerEventId: string;
      readonly providerPaymentId?: string | null;
      readonly complianceApproved?: boolean;
      readonly holdWindowHours?: number;
    }
  | {
      readonly type: 'APPROVE_RELEASE';
      readonly markListingSold?: boolean;
    }
  | {
      readonly type: 'RELEASE_TO_SELLER';
      readonly requireBuyerApproval?: boolean;
      readonly markListingSold?: boolean;
    }
  | {
      readonly type: 'REFUND_TO_BUYER';
      readonly reason?: string;
    }
  | {
      readonly type: 'EXPIRE';
    }
  | {
      readonly type: 'CANCEL';
      readonly reason?: string;
    };

/**
 * Enforces the **fail-closed** regulatory/RBI compliance gate (`00 D-17`, `01 OQ-7`).
 * Any value other than strict `true` throws `DomainError.forbidden` (`RESERVATIONS_COMPLIANCE_NOT_APPROVED`).
 */
export function assertReservationsComplianceApproved(
  complianceApproved?: boolean,
): void {
  if (complianceApproved !== true) {
    throw DomainError.forbidden(
      `${RESERVATIONS_COMPLIANCE_NOT_APPROVED}: Protected reservations are disabled pending legal/RBI compliance sign-off`,
      {
        messageKey: 'errors.reservations_compliance_not_approved',
        details: [
          {
            field: 'complianceApproved',
            issue: RESERVATIONS_COMPLIANCE_NOT_APPROVED,
            message: 'complianceApproved must be explicitly true',
          },
        ],
      },
    );
  }
}

/**
 * Computes the maximum allowed reservation token hold for a listing price:
 * `Math.min(25_000, Math.floor(listingPriceInr * 0.05))`.
 */
export function computeMaxReservationTokenInr(listingPriceInr: number): number {
  if (!Number.isInteger(listingPriceInr) || listingPriceInr <= 0) {
    throw DomainError.validation('listingPriceInr must be a positive whole-rupee integer', [
      {
        field: 'listingPriceInr',
        issue: 'invalid_listing_price',
        message: 'Listing must have a positive whole-rupee INR price',
      },
    ]);
  }

  return Math.min(
    MAX_RESERVATION_TOKEN_INR,
    Math.floor(listingPriceInr * MAX_RESERVATION_LISTING_PRICE_RATIO),
  );
}

/**
 * Validates reservation token hold bounds:
 * `100 <= amountInr <= Math.min(25_000, Math.floor(listingPriceInr * 0.05))`.
 */
export function assertValidReservationTokenAmount(
  amountInr: number,
  listingPriceInr: number,
): number {
  const maxAllowed = computeMaxReservationTokenInr(listingPriceInr);

  if (maxAllowed < MIN_RESERVATION_TOKEN_INR) {
    throw DomainError.validation(
      `Listing price ₹${listingPriceInr} is too low for a minimum ₹${MIN_RESERVATION_TOKEN_INR} (5%) token hold`,
      [
        {
          field: 'listingPriceInr',
          issue: 'listing_price_below_reservation_minimum',
          message: `5% of listingPriceInr must be at least ₹${MIN_RESERVATION_TOKEN_INR}`,
        },
      ],
    );
  }

  if (!Number.isInteger(amountInr) || amountInr < MIN_RESERVATION_TOKEN_INR) {
    throw DomainError.validation(
      `Reservation token amount must be an integer >= ₹${MIN_RESERVATION_TOKEN_INR}`,
      [
        {
          field: 'amountInr',
          issue: 'below_minimum_token_amount',
          message: `Minimum token hold is ₹${MIN_RESERVATION_TOKEN_INR}`,
        },
      ],
    );
  }

  if (amountInr > maxAllowed) {
    throw DomainError.validation(
      `Reservation token amount ₹${amountInr} exceeds cap ₹${maxAllowed} (min(₹25,000, 5% of listing price))`,
      [
        {
          field: 'amountInr',
          issue: 'exceeds_token_hold_cap',
          message: `Maximum allowed token hold for this listing is ₹${maxAllowed}`,
        },
      ],
    );
  }

  return maxAllowed;
}

/**
 * Ensures a user cannot place a token hold on their own listing.
 */
export function assertNotSelfReservation(buyerId: string, sellerId: string): void {
  if (buyerId === sellerId) {
    throw DomainError.forbidden('Sellers cannot place a reservation hold on their own listing');
  }
}

function resolveHoldExpiresAt(now: Date, holdWindowHours?: number): Date {
  const hours = holdWindowHours ?? RESERVATION_HOLD_WINDOW_HOURS;
  if (!Number.isFinite(hours) || hours <= 0 || hours > RESERVATION_HOLD_WINDOW_HOURS) {
    throw DomainError.validation(
      `holdWindowHours must be between (0, ${RESERVATION_HOLD_WINDOW_HOURS}]`,
      [
        {
          field: 'holdWindowHours',
          issue: 'invalid_hold_window',
          message: `Hold window cannot exceed ${RESERVATION_HOLD_WINDOW_HOURS} hours`,
        },
      ],
    );
  }
  return new Date(now.getTime() + Math.round(hours * MS_PER_HOUR));
}

/**
 * Pure check evaluating whether an open (`PENDING_CAPTURE` | `HELD`) reservation has passed `holdExpiresAt`.
 */
export function isReservationHoldExpired(
  reservation: Pick<ReservationSnapshot, 'status' | 'holdExpiresAt'>,
  now: Date,
): boolean {
  assertValidClock(now);
  if (reservation.status !== 'PENDING_CAPTURE' && reservation.status !== 'HELD') {
    return false;
  }
  return now.getTime() >= reservation.holdExpiresAt.getTime();
}

/**
 * Pure factory creating a `PENDING_CAPTURE` protected reservation (`P4-DOM-01`, `00 D-17`).
 */
export function createReservation(
  input: CreateReservationInput,
  ctx: MachineContext,
): TransitionResult<ReservationSnapshot, ReservationSideEffect> {
  assertValidClock(ctx.now);
  assertReservationsComplianceApproved(input.complianceApproved);

  const actor = assertActiveUser(ctx);
  if (actor.userId !== input.buyerId) {
    throw DomainError.forbidden('Authenticated actor must match reservation buyerId');
  }

  assertNotSelfReservation(input.buyerId, input.sellerId);

  if (input.hasActiveReservationOnListing) {
    throw DomainError.conflict('Listing already has an active reservation hold');
  }

  if (input.listingStatus !== 'ACTIVE') {
    throw DomainError.invalidTransition(
      `Only ACTIVE listings can be reserved with a token hold (got ${input.listingStatus})`,
    );
  }

  assertValidReservationTokenAmount(input.amountInr, input.listingPriceInr);
  const holdExpiresAt = resolveHoldExpiresAt(ctx.now, input.holdWindowHours);

  const snapshot: ReservationSnapshot = {
    id: input.id,
    listingId: input.listingId,
    conversationId: input.conversationId ?? null,
    buyerId: input.buyerId,
    sellerId: input.sellerId,
    listingPriceInr: input.listingPriceInr,
    amountInr: input.amountInr,
    status: 'PENDING_CAPTURE',
    providerPaymentId: null,
    captureEventId: null,
    buyerReleaseApproved: false,
    sellerReleaseApproved: false,
    refundIssued: false,
    refundReason: null,
    cancellationReason: null,
    capturedAt: null,
    holdExpiresAt,
    settledAt: null,
    createdAt: ctx.now,
    updatedAt: ctx.now,
    version: 1,
  };

  const createdEvent = createDomainEvent(
    'ReservationCreated',
    {
      reservationId: snapshot.id,
      listingId: snapshot.listingId,
      buyerId: snapshot.buyerId,
      sellerId: snapshot.sellerId,
      amountInr: snapshot.amountInr,
    },
    {
      now: ctx.now,
      aggregateType: 'Reservation',
      aggregateId: snapshot.id,
      actorId: actor.userId,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: snapshot,
    events: [createdEvent],
    effects: [
      {
        kind: 'SCHEDULE_RESERVATION_EXPIRY',
        reservationId: snapshot.id,
        runAt: holdExpiresAt.toISOString(),
      },
    ],
  });
}

function buildReleaseTransition(
  reservation: ReservationSnapshot,
  markListingSold: boolean,
  actorId: string | undefined,
  ctx: MachineContext,
): TransitionResult<ReservationSnapshot, ReservationSideEffect> {
  const nextState: ReservationSnapshot = {
    ...reservation,
    status: 'RELEASED_TO_SELLER',
    buyerReleaseApproved: true,
    sellerReleaseApproved: true,
    settledAt: ctx.now,
    updatedAt: ctx.now,
    version: reservation.version + 1,
  };

  const releasedEvent = createDomainEvent(
    'ReservationReleased',
    {
      reservationId: reservation.id,
      listingId: reservation.listingId,
      sellerId: reservation.sellerId,
      amountInr: reservation.amountInr,
    },
    {
      now: ctx.now,
      aggregateType: 'Reservation',
      aggregateId: reservation.id,
      ...(actorId !== undefined ? { actorId } : {}),
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: nextState,
    events: [releasedEvent],
    effects: [
      {
        kind: 'DISBURSE_PAYOUT_TO_SELLER',
        reservationId: reservation.id,
        listingId: reservation.listingId,
        sellerId: reservation.sellerId,
        amountInr: reservation.amountInr,
      },
      {
        kind: 'UNLOCK_LISTING_RESERVATION',
        listingId: reservation.listingId,
        reservationId: reservation.id,
        markListingSold,
      },
    ],
  });
}

/**
 * Pure zero-I/O state machine transitioning `ReservationSnapshot`:
 * `PENDING_CAPTURE -> HELD -> RELEASED_TO_SELLER | REFUNDED_TO_BUYER | EXPIRED | CANCELLED`
 * (plus pre-capture `PENDING_CAPTURE -> EXPIRED | CANCELLED`).
 */
export function transitionReservation(
  reservation: ReservationSnapshot,
  command: ReservationCommand,
  ctx: MachineContext,
): TransitionResult<ReservationSnapshot, ReservationSideEffect> {
  assertValidClock(ctx.now);

  switch (command.type) {
    case 'CAPTURE_PAYMENT': {
      if (command.complianceApproved !== undefined) {
        assertReservationsComplianceApproved(command.complianceApproved);
      }

      const providerEventId = command.providerEventId.trim();
      if (providerEventId.length === 0) {
        throw DomainError.validation('providerEventId is required to capture reservation payment', [
          {
            field: 'providerEventId',
            issue: 'required',
            message: 'providerEventId must be a non-empty string',
          },
        ]);
      }

      // Idempotent duplicate payment webhook delivery.
      if (reservation.status === 'HELD') {
        if (reservation.captureEventId === providerEventId) {
          return createTransitionResult({
            state: reservation,
            events: [],
            effects: [],
          });
        }
        throw DomainError.conflict(
          'Reservation is already HELD under a different payment capture event',
        );
      }

      if (reservation.status !== 'PENDING_CAPTURE') {
        throw DomainError.invalidTransition(
          `Cannot capture payment for reservation in status ${reservation.status}`,
        );
      }

      if (ctx.now.getTime() >= reservation.holdExpiresAt.getTime()) {
        throw DomainError.invalidTransition(
          'Cannot capture payment for an expired reservation order',
        );
      }

      const holdExpiresAt = resolveHoldExpiresAt(ctx.now, command.holdWindowHours);
      const nextState: ReservationSnapshot = {
        ...reservation,
        status: 'HELD',
        captureEventId: providerEventId,
        providerPaymentId: command.providerPaymentId ?? reservation.providerPaymentId,
        capturedAt: ctx.now,
        holdExpiresAt,
        updatedAt: ctx.now,
        version: reservation.version + 1,
      };

      const capturedEvent = createDomainEvent(
        'ReservationCaptured',
        {
          reservationId: reservation.id,
          listingId: reservation.listingId,
          providerEventId,
          amountInr: reservation.amountInr,
          holdExpiresAt: holdExpiresAt.toISOString(),
        },
        {
          now: ctx.now,
          aggregateType: 'Reservation',
          aggregateId: reservation.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [capturedEvent],
        effects: [
          {
            kind: 'LOCK_LISTING_RESERVATION',
            listingId: reservation.listingId,
            reservationId: reservation.id,
            holdExpiresAt: holdExpiresAt.toISOString(),
          },
          {
            kind: 'SCHEDULE_RESERVATION_EXPIRY',
            reservationId: reservation.id,
            runAt: holdExpiresAt.toISOString(),
          },
        ],
      });
    }

    case 'APPROVE_RELEASE': {
      if (reservation.status !== 'HELD') {
        throw DomainError.invalidTransition(
          `Cannot approve release for reservation in status ${reservation.status}`,
        );
      }

      if (ctx.now.getTime() >= reservation.holdExpiresAt.getTime()) {
        throw DomainError.invalidTransition(
          'Reservation hold window has expired and cannot be released to seller',
        );
      }

      const actor = assertActiveUser(ctx);
      if (actor.userId !== reservation.buyerId && actor.userId !== reservation.sellerId) {
        throw DomainError.forbidden('Only the buyer or seller can approve reservation release');
      }

      const buyerReleaseApproved =
        reservation.buyerReleaseApproved || actor.userId === reservation.buyerId;
      const sellerReleaseApproved =
        reservation.sellerReleaseApproved || actor.userId === reservation.sellerId;

      if (buyerReleaseApproved && sellerReleaseApproved) {
        return buildReleaseTransition(
          reservation,
          command.markListingSold ?? true,
          actor.userId,
          ctx,
        );
      }

      const nextState: ReservationSnapshot = {
        ...reservation,
        buyerReleaseApproved,
        sellerReleaseApproved,
        updatedAt: ctx.now,
        version: reservation.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'RELEASE_TO_SELLER': {
      if (reservation.status !== 'HELD') {
        throw DomainError.invalidTransition(
          `Cannot release reservation in status ${reservation.status}`,
        );
      }

      if (ctx.now.getTime() >= reservation.holdExpiresAt.getTime()) {
        throw DomainError.invalidTransition(
          'Reservation hold window has expired and cannot be released to seller',
        );
      }

      const actor = assertActiveUser(ctx);
      const isAdmin = actor.role === 'ADMIN' || actor.kind === 'ADMIN';
      const isBuyer = actor.userId === reservation.buyerId;
      const isSeller = actor.userId === reservation.sellerId;

      if (!isBuyer && !isSeller && !isAdmin) {
        throw DomainError.forbidden(
          'Only the buyer, seller, or an admin can release held reservation funds',
        );
      }

      if (isSeller && !isAdmin && command.requireBuyerApproval && !reservation.buyerReleaseApproved) {
        throw DomainError.forbidden(
          'Mutual buyer approval is required before seller can release held funds',
        );
      }

      return buildReleaseTransition(
        reservation,
        command.markListingSold ?? true,
        actor.userId,
        ctx,
      );
    }

    case 'REFUND_TO_BUYER': {
      if (reservation.status !== 'HELD') {
        throw DomainError.invalidTransition(
          `Cannot refund reservation in status ${reservation.status}`,
        );
      }

      const actor = resolveActor(ctx);
      const isSystem = actor.kind === 'SYSTEM_WORKER' || actor.kind === 'PAYMENT_GATEWAY';
      const isStaff =
        actor.role === 'MODERATOR' ||
        actor.role === 'ADMIN' ||
        actor.kind === 'MODERATOR' ||
        actor.kind === 'ADMIN';

      if (!isSystem && !isStaff) {
        const activeUser = assertActiveUser(actor);
        const isSeller = activeUser.userId === reservation.sellerId;
        const isBuyerAfterExpiry =
          activeUser.userId === reservation.buyerId &&
          ctx.now.getTime() >= reservation.holdExpiresAt.getTime();

        if (!isSeller && !isBuyerAfterExpiry) {
          throw DomainError.forbidden(
            'Only the seller, moderator/admin, or buyer after 72h hold expiry can trigger a refund',
          );
        }
      }

      const reason = command.reason?.trim() || 'REFUNDED_TO_BUYER';
      const nextState: ReservationSnapshot = {
        ...reservation,
        status: 'REFUNDED_TO_BUYER',
        refundIssued: true,
        refundReason: reason,
        settledAt: ctx.now,
        updatedAt: ctx.now,
        version: reservation.version + 1,
      };

      const refundedEvent = createDomainEvent(
        'ReservationRefunded',
        {
          reservationId: reservation.id,
          listingId: reservation.listingId,
          buyerId: reservation.buyerId,
          amountInr: reservation.amountInr,
          reason,
        },
        {
          now: ctx.now,
          aggregateType: 'Reservation',
          aggregateId: reservation.id,
          ...(actor.userId !== undefined ? { actorId: actor.userId } : {}),
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [refundedEvent],
        effects: [
          {
            kind: 'ISSUE_BUYER_REFUND',
            reservationId: reservation.id,
            listingId: reservation.listingId,
            buyerId: reservation.buyerId,
            amountInr: reservation.amountInr,
            reason,
          },
          {
            kind: 'UNLOCK_LISTING_RESERVATION',
            listingId: reservation.listingId,
            reservationId: reservation.id,
            markListingSold: false,
          },
        ],
      });
    }

    case 'EXPIRE': {
      if (reservation.status !== 'PENDING_CAPTURE' && reservation.status !== 'HELD') {
        throw DomainError.invalidTransition(
          `Cannot expire reservation in status ${reservation.status}`,
        );
      }

      if (ctx.now.getTime() < reservation.holdExpiresAt.getTime()) {
        throw DomainError.invalidTransition(
          'Reservation hold has not reached its 72h expiration timestamp yet',
        );
      }

      const wasHeld = reservation.status === 'HELD';
      const refundReason = wasHeld ? 'HOLD_EXPIRED_AUTO_REFUND' : null;

      const nextState: ReservationSnapshot = {
        ...reservation,
        status: 'EXPIRED',
        refundIssued: wasHeld,
        refundReason,
        settledAt: ctx.now,
        updatedAt: ctx.now,
        version: reservation.version + 1,
      };

      const events: DomainEvent[] = [
        createDomainEvent(
          'ReservationExpired',
          {
            reservationId: reservation.id,
            listingId: reservation.listingId,
            refundIssued: wasHeld,
          },
          {
            now: ctx.now,
            aggregateType: 'Reservation',
            aggregateId: reservation.id,
            ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
          },
        ),
        ...(wasHeld
          ? [
              createDomainEvent(
                'ReservationRefunded',
                {
                  reservationId: reservation.id,
                  listingId: reservation.listingId,
                  buyerId: reservation.buyerId,
                  amountInr: reservation.amountInr,
                  reason: 'HOLD_EXPIRED_AUTO_REFUND',
                },
                {
                  now: ctx.now,
                  aggregateType: 'Reservation',
                  aggregateId: reservation.id,
                  ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
                },
              ),
            ]
          : []),
      ];

      const effects: ReservationSideEffect[] = wasHeld
        ? [
            {
              kind: 'ISSUE_BUYER_REFUND',
              reservationId: reservation.id,
              listingId: reservation.listingId,
              buyerId: reservation.buyerId,
              amountInr: reservation.amountInr,
              reason: 'HOLD_EXPIRED_AUTO_REFUND',
            },
            {
              kind: 'UNLOCK_LISTING_RESERVATION',
              listingId: reservation.listingId,
              reservationId: reservation.id,
              markListingSold: false,
            },
          ]
        : [];

      return createTransitionResult({
        state: nextState,
        events,
        effects,
      });
    }

    case 'CANCEL': {
      if (reservation.status !== 'PENDING_CAPTURE' && reservation.status !== 'HELD') {
        throw DomainError.invalidTransition(
          `Cannot cancel reservation in status ${reservation.status}`,
        );
      }

      const actor = resolveActor(ctx);
      const isSystem = actor.kind === 'SYSTEM_WORKER';
      const isStaff =
        actor.role === 'MODERATOR' ||
        actor.role === 'ADMIN' ||
        actor.kind === 'MODERATOR' ||
        actor.kind === 'ADMIN';

      let cancelledBy = actor.userId ?? actor.kind;

      if (!isSystem && !isStaff) {
        const activeUser = assertActiveUser(actor);
        cancelledBy = activeUser.userId;
        const isBuyer = activeUser.userId === reservation.buyerId;
        const isSeller = activeUser.userId === reservation.sellerId;

        if (!isBuyer && !isSeller) {
          throw DomainError.forbidden('Only reservation participants can cancel a reservation');
        }

        if (reservation.status === 'HELD' && isBuyer) {
          throw DomainError.forbidden(
            'Buyer cannot unilaterally cancel an active HELD reservation before hold expiry',
          );
        }
      }

      const wasHeld = reservation.status === 'HELD';
      const reason =
        command.reason?.trim() || (wasHeld ? 'SELLER_CANCELLED_AUTO_REFUND' : 'CANCELLED');

      const nextState: ReservationSnapshot = {
        ...reservation,
        status: 'CANCELLED',
        refundIssued: wasHeld,
        refundReason: wasHeld ? reason : null,
        cancellationReason: reason,
        settledAt: ctx.now,
        updatedAt: ctx.now,
        version: reservation.version + 1,
      };

      const events: DomainEvent[] = [
        createDomainEvent(
          'ReservationCancelled',
          {
            reservationId: reservation.id,
            listingId: reservation.listingId,
            cancelledBy,
            refundIssued: wasHeld,
          },
          {
            now: ctx.now,
            aggregateType: 'Reservation',
            aggregateId: reservation.id,
            ...(actor.userId !== undefined ? { actorId: actor.userId } : {}),
            ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
          },
        ),
        ...(wasHeld
          ? [
              createDomainEvent(
                'ReservationRefunded',
                {
                  reservationId: reservation.id,
                  listingId: reservation.listingId,
                  buyerId: reservation.buyerId,
                  amountInr: reservation.amountInr,
                  reason,
                },
                {
                  now: ctx.now,
                  aggregateType: 'Reservation',
                  aggregateId: reservation.id,
                  ...(actor.userId !== undefined ? { actorId: actor.userId } : {}),
                  ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
                },
              ),
            ]
          : []),
      ];

      const effects: ReservationSideEffect[] = wasHeld
        ? [
            {
              kind: 'ISSUE_BUYER_REFUND',
              reservationId: reservation.id,
              listingId: reservation.listingId,
              buyerId: reservation.buyerId,
              amountInr: reservation.amountInr,
              reason,
            },
            {
              kind: 'UNLOCK_LISTING_RESERVATION',
              listingId: reservation.listingId,
              reservationId: reservation.id,
              markListingSold: false,
            },
          ]
        : [];

      return createTransitionResult({
        state: nextState,
        events,
        effects,
      });
    }
  }
}
