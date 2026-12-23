import type { BoostPlan, ListingStatus } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent, type DomainEvent } from '../events/DomainEvent.js';
import {
  assertPromotedCountWithinCap,
  MAX_PROMOTED_PER_PAGE,
} from '../guards/riskScoring.js';
import {
  assertActiveUser,
  assertValidClock,
  createTransitionResult,
  type MachineContext,
  type TransitionResult,
} from './types.js';

const MS_PER_DAY = 86_400_000;

export type BoostLifecycleStatus =
  | 'PENDING_PAYMENT'
  | 'ACTIVE'
  | 'FAILED'
  | 'EXPIRED'
  | 'TERMINATED';

/** Canonical duration in days for each `BoostPlan`. */
export const BOOST_PLAN_DURATIONS_DAYS: Readonly<Record<BoostPlan, number>> = Object.freeze({
  BOOST_3D: 3,
  BOOST_7D: 7,
  TOP_7D: 7,
  REFERRAL_5D: 5,
});

export interface BoostSnapshot {
  readonly id: string;
  readonly listingId: string;
  readonly userId: string;
  readonly plan: BoostPlan;
  readonly status: BoostLifecycleStatus;
  readonly priceInr: number;
  readonly paymentEventId: string | null;
  readonly activatedAt: Date | null;
  readonly expiresAt: Date | null;
  readonly terminatedAt: Date | null;
  readonly terminationReason: string | null;
  readonly version: number;
}

export type BoostSideEffect =
  | { readonly kind: 'APPLY_LISTING_BOOST'; readonly listingId: string; readonly boostId: string; readonly plan: BoostPlan; readonly boostedUntil: string }
  | { readonly kind: 'CLEAR_LISTING_BOOST'; readonly listingId: string; readonly boostId: string }
  | { readonly kind: 'ISSUE_BOOST_REFUND'; readonly boostId: string; readonly listingId: string; readonly reason: string };

export interface CreateBoostInput {
  readonly id: string;
  readonly listingId: string;
  readonly userId: string;
  readonly listingStatus: ListingStatus;
  readonly plan: BoostPlan;
  readonly priceInr: number;
}

export type BoostCommand =
  | {
      readonly type: 'ACTIVATE';
      readonly paymentEventId: string;
      readonly currentPromotedCountOnPage?: number;
    }
  | {
      readonly type: 'FAIL_PAYMENT';
      readonly reason?: string;
    }
  | {
      readonly type: 'EXPIRE';
    }
  | {
      readonly type: 'TERMINATE';
      readonly reason: string;
      readonly refund?: boolean;
    };

/**
 * Pure factory creating a `PENDING_PAYMENT` boost order.
 */
export function createBoostOrder(
  input: CreateBoostInput,
  ctx: MachineContext,
): TransitionResult<BoostSnapshot, BoostSideEffect> {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.userId) {
    throw DomainError.forbidden('Only the listing owner can purchase a boost');
  }

  if (input.listingStatus !== 'ACTIVE') {
    throw DomainError.invalidTransition(
      `Only ACTIVE listings can be boosted (got ${input.listingStatus})`,
    );
  }

  if (!Number.isInteger(input.priceInr) || input.priceInr <= 0) {
    throw DomainError.validation('Boost price must be a positive integer in INR', [
      { field: 'priceInr', issue: 'invalid_price', message: 'Must be a positive whole rupee integer' },
    ]);
  }

  const snapshot: BoostSnapshot = {
    id: input.id,
    listingId: input.listingId,
    userId: input.userId,
    plan: input.plan,
    status: 'PENDING_PAYMENT',
    priceInr: input.priceInr,
    paymentEventId: null,
    activatedAt: null,
    expiresAt: null,
    terminatedAt: null,
    terminationReason: null,
    version: 1,
  };

  return createTransitionResult({
    state: snapshot,
    events: [],
    effects: [],
  });
}

/**
 * Pure state machine transitioning `BoostSnapshot`:
 * `PENDING_PAYMENT -> ACTIVE | FAILED | EXPIRED`
 * `ACTIVE -> EXPIRED | TERMINATED`
 *
 * Idempotent when receiving a duplicate `ACTIVATE` webhook event matching `paymentEventId`.
 */
export function transitionBoost(
  boost: BoostSnapshot,
  command: BoostCommand,
  ctx: MachineContext,
): TransitionResult<BoostSnapshot, BoostSideEffect> {
  assertValidClock(ctx.now);

  switch (command.type) {
    case 'ACTIVATE': {
      // Idempotent duplicate webhook handling.
      if (boost.status === 'ACTIVE') {
        if (boost.paymentEventId === command.paymentEventId) {
          return createTransitionResult({
            state: boost,
            events: [],
            effects: [],
          });
        }
        throw DomainError.conflict(
          'Boost is already active under a different payment event',
        );
      }

      if (boost.status !== 'PENDING_PAYMENT') {
        throw DomainError.invalidTransition(
          `Cannot activate boost from status ${boost.status}`,
        );
      }

      if (command.currentPromotedCountOnPage !== undefined) {
        assertPromotedCountWithinCap(
          command.currentPromotedCountOnPage + 1,
          MAX_PROMOTED_PER_PAGE,
        );
      }

      const durationDays = BOOST_PLAN_DURATIONS_DAYS[boost.plan];
      const expiresAt = new Date(ctx.now.getTime() + durationDays * MS_PER_DAY);

      const nextState: BoostSnapshot = {
        ...boost,
        status: 'ACTIVE',
        paymentEventId: command.paymentEventId,
        activatedAt: ctx.now,
        expiresAt,
        version: boost.version + 1,
      };

      const event = createDomainEvent(
        'BoostActivated',
        {
          boostId: boost.id,
          listingId: boost.listingId,
          plan: boost.plan,
        },
        {
          now: ctx.now,
          aggregateType: 'Boost',
          aggregateId: boost.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          {
            kind: 'APPLY_LISTING_BOOST',
            listingId: boost.listingId,
            boostId: boost.id,
            plan: boost.plan,
            boostedUntil: expiresAt.toISOString(),
          },
        ],
      });
    }

    case 'FAIL_PAYMENT': {
      if (boost.status !== 'PENDING_PAYMENT') {
        throw DomainError.invalidTransition(
          `Cannot fail payment for boost in status ${boost.status}`,
        );
      }

      const nextState: BoostSnapshot = {
        ...boost,
        status: 'FAILED',
        terminationReason: command.reason ?? 'PAYMENT_FAILED',
        version: boost.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'EXPIRE': {
      if (boost.status !== 'PENDING_PAYMENT' && boost.status !== 'ACTIVE') {
        throw DomainError.invalidTransition(
          `Cannot expire boost in status ${boost.status}`,
        );
      }

      if (
        boost.status === 'ACTIVE' &&
        boost.expiresAt !== null &&
        ctx.now.getTime() < boost.expiresAt.getTime()
      ) {
        throw DomainError.invalidTransition('Boost has not reached its expiration timestamp yet');
      }

      const nextState: BoostSnapshot = {
        ...boost,
        status: 'EXPIRED',
        version: boost.version + 1,
      };

      const event = createDomainEvent(
        'BoostExpired',
        {
          boostId: boost.id,
          listingId: boost.listingId,
        },
        {
          now: ctx.now,
          aggregateType: 'Boost',
          aggregateId: boost.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      const effects: BoostSideEffect[] =
        boost.status === 'ACTIVE'
          ? [{ kind: 'CLEAR_LISTING_BOOST', listingId: boost.listingId, boostId: boost.id }]
          : [];

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'TERMINATE': {
      if (boost.status !== 'ACTIVE') {
        throw DomainError.invalidTransition(
          `Cannot terminate boost in status ${boost.status}`,
        );
      }

      const nextState: BoostSnapshot = {
        ...boost,
        status: 'TERMINATED',
        terminatedAt: ctx.now,
        terminationReason: command.reason,
        version: boost.version + 1,
      };

      const events: DomainEvent[] = command.refund
        ? [
            createDomainEvent(
              'BoostRefunded',
              { boostId: boost.id, listingId: boost.listingId },
              {
                now: ctx.now,
                aggregateType: 'Boost',
                aggregateId: boost.id,
                ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
              },
            ),
          ]
        : [];

      const effects: BoostSideEffect[] = [
        { kind: 'CLEAR_LISTING_BOOST', listingId: boost.listingId, boostId: boost.id },
        ...(command.refund
          ? [
              {
                kind: 'ISSUE_BOOST_REFUND' as const,
                boostId: boost.id,
                listingId: boost.listingId,
                reason: command.reason,
              },
            ]
          : []),
      ];

      return createTransitionResult({
        state: nextState,
        events,
        effects,
      });
    }
  }
}
