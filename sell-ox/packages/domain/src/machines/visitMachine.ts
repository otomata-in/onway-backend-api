import {
  MIN_VISIT_LEAD_MINUTES,
  VISIT_REMINDER_LEAD_HOURS,
  type DealStage,
  type NotificationType,
  type VisitCompletionOutcome,
  type VisitCustomLocationDto,
  type VisitStatus,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent, type DomainEvent } from '../events/DomainEvent.js';
import { assertValidCoordinates, type GeoPoint } from '../guards/locationPrivacy.js';
import {
  assertActiveUser,
  assertValidClock,
  createTransitionResult,
  resolveActor,
  type MachineContext,
  type TransitionResult,
} from './types.js';

export { MIN_VISIT_LEAD_MINUTES, VISIT_REMINDER_LEAD_HOURS };

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MAX_VISIT_NOTES_LENGTH = 500;
const MAX_CANCEL_REASON_LENGTH = 240;
const MAX_CUSTOM_LABEL_LENGTH = 160;

export interface VisitSnapshot {
  readonly id: string;
  readonly conversationId: string;
  readonly listingId: string;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly proposerId: string;
  readonly safeMeetSpotId: string | null;
  readonly customLocation: VisitCustomLocationDto | null;
  readonly exactListingPoint: GeoPoint | null;
  readonly scheduledAt: Date;
  readonly status: VisitStatus;
  readonly notes: string | null;
  readonly cancelReason: string | null;
  readonly exactLocationRevealed: boolean;
  readonly revealedPoint: GeoPoint | null;
  readonly confirmedAt: Date | null;
  readonly completedAt: Date | null;
  readonly cancelledAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly version: number;
}

export type VisitSideEffect =
  | {
      readonly kind: 'SET_CONVERSATION_DEAL_STAGE';
      readonly conversationId: string;
      readonly dealStage: Extract<DealStage, 'VISIT_SCHEDULED' | 'COMPLETED'>;
    }
  | {
      readonly kind: 'SET_DEAL_EXACT_LOCATION_REVEAL';
      readonly conversationId: string;
      readonly listingId: string;
      readonly revealed: boolean;
    }
  | {
      readonly kind: 'SCHEDULE_VISIT_REMINDER';
      readonly visitId: string;
      readonly conversationId: string;
      readonly remindAt: string;
    }
  | {
      readonly kind: 'CANCEL_VISIT_REMINDER';
      readonly visitId: string;
    }
  | {
      readonly kind: 'ENQUEUE_NOTIFICATION';
      readonly userId: string;
      readonly notificationType: Extract<
        NotificationType,
        'VISIT_REQUESTED' | 'VISIT_UPDATED'
      >;
      readonly visitId: string;
    };

export interface ProposeVisitInput {
  readonly id: string;
  readonly conversationId: string;
  readonly listingId: string;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly proposerId: string;
  readonly scheduledAt: Date;
  readonly safeMeetSpotId?: string | null;
  readonly customLocation?: VisitCustomLocationDto | null;
  readonly exactListingPoint?: GeoPoint | null;
  readonly notes?: string | null;
  readonly minLeadMinutes?: number;
}

export type VisitCommand =
  | {
      readonly type: 'CONFIRM';
      readonly note?: string | null;
      readonly revealExactLocation?: boolean;
      readonly revealedPoint?: GeoPoint | null;
    }
  | {
      readonly type: 'RESCHEDULE';
      readonly scheduledAt: Date;
      readonly safeMeetSpotId?: string | null;
      readonly customLocation?: VisitCustomLocationDto | null;
      readonly notes?: string | null;
      readonly resetToProposed?: boolean;
      readonly minLeadMinutes?: number;
    }
  | {
      readonly type: 'CANCEL';
      readonly reason?: string | null;
    }
  | {
      readonly type: 'COMPLETE';
      readonly outcome?: VisitCompletionOutcome;
      readonly notes?: string | null;
    }
  | {
      readonly type: 'NO_SHOW';
      readonly notes?: string | null;
    };

/**
 * Returns `true` when `status` represents an active/open visit (`PROPOSED`, `CONFIRMED`, `RESCHEDULED`).
 */
export function isOpenVisitStatus(status: VisitStatus): boolean {
  return (
    status === 'PROPOSED' ||
    status === 'CONFIRMED' ||
    status === 'RESCHEDULED'
  );
}

/**
 * Enforces that `scheduledAt` is a valid future timestamp (`> now + minLeadMinutes`).
 */
export function assertFutureVisitWindow(
  scheduledAt: Date,
  now: Date,
  minLeadMinutes = 0,
): void {
  assertValidClock(now);
  if (!(scheduledAt instanceof Date) || Number.isNaN(scheduledAt.getTime())) {
    throw DomainError.validation('scheduledAt must be a valid Date instance', [
      {
        field: 'scheduledAt',
        issue: 'invalid_date',
        message: 'Valid UTC Date instance is required for scheduledAt',
      },
    ]);
  }

  const minAllowedMs = now.getTime() + Math.max(0, minLeadMinutes) * MS_PER_MINUTE;
  if (scheduledAt.getTime() <= minAllowedMs) {
    throw DomainError.validation(
      minLeadMinutes > 0
        ? `Visit scheduledAt must be at least ${minLeadMinutes} minutes in the future`
        : 'Visit scheduledAt must be in the future',
      [
        {
          field: 'scheduledAt',
          issue: 'not_in_future',
          message: 'Visit must be scheduled for a future time window',
        },
      ],
    );
  }
}

function sanitizeOptionalText(
  raw: string | null | undefined,
  field: string,
  maxLength: number,
): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (trimmed.length > maxLength) {
    throw DomainError.validation(
      `${field} must be at most ${maxLength} characters`,
      [
        {
          field,
          issue: 'too_long',
          message: `${field} exceeds ${maxLength} characters`,
        },
      ],
    );
  }
  return trimmed;
}

function validateLocationChoice(params: {
  readonly safeMeetSpotId?: string | null;
  readonly customLocation?: VisitCustomLocationDto | null;
}): {
  readonly safeMeetSpotId: string | null;
  readonly customLocation: VisitCustomLocationDto | null;
} {
  const spotId = params.safeMeetSpotId?.trim() || null;
  const custom = params.customLocation ?? null;

  if (!spotId && !custom) {
    throw DomainError.validation(
      'Provide either safeMeetSpotId or customLocation for a visit',
      [
        {
          field: 'safeMeetSpotId',
          issue: 'location_required',
          message: 'Either safeMeetSpotId or customLocation is required',
        },
      ],
    );
  }

  if (spotId && custom) {
    throw DomainError.validation(
      'Provide either safeMeetSpotId or customLocation, not both',
      [
        {
          field: 'customLocation',
          issue: 'mutually_exclusive_location',
          message: 'safeMeetSpotId and customLocation are mutually exclusive',
        },
      ],
    );
  }

  if (custom) {
    const cleanLabel = custom.label.trim();
    if (cleanLabel.length === 0 || cleanLabel.length > MAX_CUSTOM_LABEL_LENGTH) {
      throw DomainError.validation(
        `customLocation.label must be 1..${MAX_CUSTOM_LABEL_LENGTH} characters`,
        [
          {
            field: 'customLocation.label',
            issue: 'invalid_label',
            message: `Label must be between 1 and ${MAX_CUSTOM_LABEL_LENGTH} characters`,
          },
        ],
      );
    }
    assertValidCoordinates(custom.point.lat, custom.point.lng, 'customLocation.point');
    return {
      safeMeetSpotId: null,
      customLocation: Object.freeze({
        label: cleanLabel,
        point: Object.freeze({ lat: custom.point.lat, lng: custom.point.lng }),
      }),
    };
  }

  return {
    safeMeetSpotId: spotId,
    customLocation: null,
  };
}

function assertParticipantActor(
  visit: Pick<VisitSnapshot, 'buyerId' | 'sellerId'>,
  ctx: MachineContext,
): { readonly userId: string; readonly counterpartyId: string } {
  const actor = assertActiveUser(ctx);
  if (actor.userId !== visit.buyerId && actor.userId !== visit.sellerId) {
    throw DomainError.forbidden(
      'Only conversation participants (buyer or seller) can perform visit actions',
    );
  }
  const counterpartyId =
    actor.userId === visit.buyerId ? visit.sellerId : visit.buyerId;
  return { userId: actor.userId, counterpartyId };
}

/**
 * Pure factory creating a `PROPOSED` visit (`10 §8.3`).
 * Privacy invariant: `exactLocationRevealed` is unconditionally `false` and `revealedPoint` is `null`.
 */
export function proposeVisit(
  input: ProposeVisitInput,
  ctx: MachineContext,
): TransitionResult<VisitSnapshot, VisitSideEffect> {
  assertValidClock(ctx.now);

  if (input.buyerId === input.sellerId) {
    throw DomainError.validation('buyerId and sellerId must be distinct users', [
      {
        field: 'buyerId',
        issue: 'self_deal',
        message: 'Buyer and seller cannot be the same user',
      },
    ]);
  }

  const actor = assertActiveUser(ctx);
  if (actor.userId !== input.proposerId) {
    throw DomainError.forbidden('Authenticated actor must match proposerId');
  }

  if (
    input.proposerId !== input.buyerId &&
    input.proposerId !== input.sellerId
  ) {
    throw DomainError.forbidden(
      'Only conversation participants (buyer or seller) can propose a visit',
    );
  }

  assertFutureVisitWindow(
    input.scheduledAt,
    ctx.now,
    input.minLeadMinutes ?? 0,
  );

  const locationChoice = validateLocationChoice({
    safeMeetSpotId: input.safeMeetSpotId,
    customLocation: input.customLocation,
  });

  if (input.exactListingPoint) {
    assertValidCoordinates(
      input.exactListingPoint.lat,
      input.exactListingPoint.lng,
      'exactListingPoint',
    );
  }

  const cleanNotes = sanitizeOptionalText(
    input.notes,
    'notes',
    MAX_VISIT_NOTES_LENGTH,
  );

  const counterpartyId =
    input.proposerId === input.buyerId ? input.sellerId : input.buyerId;

  const snapshot: VisitSnapshot = {
    id: input.id,
    conversationId: input.conversationId,
    listingId: input.listingId,
    buyerId: input.buyerId,
    sellerId: input.sellerId,
    proposerId: input.proposerId,
    safeMeetSpotId: locationChoice.safeMeetSpotId,
    customLocation: locationChoice.customLocation,
    exactListingPoint: input.exactListingPoint
      ? Object.freeze({
          lat: input.exactListingPoint.lat,
          lng: input.exactListingPoint.lng,
        })
      : null,
    scheduledAt: input.scheduledAt,
    status: 'PROPOSED',
    notes: cleanNotes,
    cancelReason: null,
    exactLocationRevealed: false,
    revealedPoint: null,
    confirmedAt: null,
    completedAt: null,
    cancelledAt: null,
    createdAt: ctx.now,
    updatedAt: ctx.now,
    version: 1,
  };

  const event = createDomainEvent(
    'VisitProposed',
    {
      visitId: snapshot.id,
      conversationId: snapshot.conversationId,
    },
    {
      now: ctx.now,
      aggregateType: 'Visit',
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
        kind: 'ENQUEUE_NOTIFICATION',
        userId: counterpartyId,
        notificationType: 'VISIT_REQUESTED',
        visitId: snapshot.id,
      },
    ],
  });
}

/**
 * Pure state machine transitioning `VisitSnapshot` (`10 §8`, `10 §19`):
 * `PROPOSED -> CONFIRMED | RESCHEDULED | CANCELLED`
 * `RESCHEDULED -> CONFIRMED | RESCHEDULED | CANCELLED`
 * `CONFIRMED -> RESCHEDULED | CANCELLED | COMPLETED | NO_SHOW`
 *
 * Privacy invariant:
 * - `exactLocationRevealed` becomes `true` ONLY when transitioning to `CONFIRMED`.
 * - Rescheduling (to `RESCHEDULED` or `PROPOSED`), cancelling, or completing resets
 *   `exactLocationRevealed` to `false` and `revealedPoint` to `null`.
 */
export function transitionVisit(
  visit: VisitSnapshot,
  command: VisitCommand,
  ctx: MachineContext,
): TransitionResult<VisitSnapshot, VisitSideEffect> {
  assertValidClock(ctx.now);

  if (
    visit.status === 'CANCELLED' ||
    visit.status === 'COMPLETED' ||
    visit.status === 'NO_SHOW'
  ) {
    throw DomainError.invalidTransition(
      `Visit in terminal status ${visit.status} cannot handle command ${command.type}`,
    );
  }

  switch (command.type) {
    case 'CONFIRM': {
      if (visit.status !== 'PROPOSED' && visit.status !== 'RESCHEDULED') {
        throw DomainError.invalidTransition(
          `Visit in status ${visit.status} cannot be confirmed`,
        );
      }

      const { userId, counterpartyId } = assertParticipantActor(visit, ctx);

      // Strict turn-taking: proposer cannot confirm their own proposal (`10 §8.3`)
      if (userId === visit.proposerId) {
        throw DomainError.forbidden(
          'Visit proposer cannot confirm their own visit proposal; counterparty must confirm',
        );
      }

      if (visit.scheduledAt.getTime() <= ctx.now.getTime()) {
        throw DomainError.invalidTransition(
          'Cannot confirm a visit whose scheduled time has already passed',
        );
      }

      const confirmNote =
        command.note !== undefined
          ? sanitizeOptionalText(command.note, 'note', MAX_VISIT_NOTES_LENGTH)
          : visit.notes;

      const revealExact = command.revealExactLocation ?? true;
      let resolvedPoint: GeoPoint | null = null;
      if (revealExact) {
        const candidatePoint =
          command.revealedPoint ??
          visit.exactListingPoint ??
          visit.customLocation?.point ??
          null;
        if (candidatePoint) {
          assertValidCoordinates(
            candidatePoint.lat,
            candidatePoint.lng,
            'revealedPoint',
          );
          resolvedPoint = Object.freeze({
            lat: candidatePoint.lat,
            lng: candidatePoint.lng,
          });
        }
      }

      const nextState: VisitSnapshot = {
        ...visit,
        status: 'CONFIRMED',
        notes: confirmNote,
        exactLocationRevealed: revealExact,
        revealedPoint: revealExact ? resolvedPoint : null,
        confirmedAt: ctx.now,
        updatedAt: ctx.now,
        version: visit.version + 1,
      };

      const events: DomainEvent[] = [
        createDomainEvent(
          'VisitConfirmed',
          {
            visitId: visit.id,
            conversationId: visit.conversationId,
          },
          {
            now: ctx.now,
            aggregateType: 'Visit',
            aggregateId: visit.id,
            actorId: userId,
            ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
          },
        ),
      ];

      const effects: VisitSideEffect[] = [
        {
          kind: 'SET_CONVERSATION_DEAL_STAGE',
          conversationId: visit.conversationId,
          dealStage: 'VISIT_SCHEDULED',
        },
        {
          kind: 'SET_DEAL_EXACT_LOCATION_REVEAL',
          conversationId: visit.conversationId,
          listingId: visit.listingId,
          revealed: revealExact,
        },
        {
          kind: 'ENQUEUE_NOTIFICATION',
          userId: counterpartyId,
          notificationType: 'VISIT_UPDATED',
          visitId: visit.id,
        },
      ];

      if (revealExact) {
        events.push(
          createDomainEvent(
            'DealLocationRevealed',
            {
              listingId: visit.listingId,
              conversationId: visit.conversationId,
            },
            {
              now: ctx.now,
              aggregateType: 'Visit',
              aggregateId: visit.id,
              actorId: userId,
              ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
            },
          ),
        );
      }

      const remindAtMs =
        visit.scheduledAt.getTime() - VISIT_REMINDER_LEAD_HOURS * MS_PER_HOUR;
      if (remindAtMs > ctx.now.getTime()) {
        effects.push({
          kind: 'SCHEDULE_VISIT_REMINDER',
          visitId: visit.id,
          conversationId: visit.conversationId,
          remindAt: new Date(remindAtMs).toISOString(),
        });
      }

      return createTransitionResult({
        state: nextState,
        events,
        effects,
      });
    }

    case 'RESCHEDULE': {
      const { userId, counterpartyId } = assertParticipantActor(visit, ctx);

      assertFutureVisitWindow(
        command.scheduledAt,
        ctx.now,
        command.minLeadMinutes ?? 0,
      );

      let nextSpotId = visit.safeMeetSpotId;
      let nextCustomLocation = visit.customLocation;

      const updatingLocation =
        command.safeMeetSpotId !== undefined ||
        command.customLocation !== undefined;

      if (updatingLocation) {
        if (command.safeMeetSpotId && command.customLocation) {
          throw DomainError.validation(
            'Provide either safeMeetSpotId or customLocation on reschedule, not both',
            [
              {
                field: 'customLocation',
                issue: 'mutually_exclusive_location',
                message: 'safeMeetSpotId and customLocation are mutually exclusive',
              },
            ],
          );
        }

        if (command.safeMeetSpotId) {
          const validated = validateLocationChoice({
            safeMeetSpotId: command.safeMeetSpotId,
            customLocation: null,
          });
          nextSpotId = validated.safeMeetSpotId;
          nextCustomLocation = null;
        } else if (command.customLocation) {
          const validated = validateLocationChoice({
            safeMeetSpotId: null,
            customLocation: command.customLocation,
          });
          nextSpotId = null;
          nextCustomLocation = validated.customLocation;
        } else {
          throw DomainError.validation(
            'Rescheduled visit must retain either safeMeetSpotId or customLocation',
            [
              {
                field: 'safeMeetSpotId',
                issue: 'location_required',
                message: 'Visit cannot clear both safeMeetSpotId and customLocation',
              },
            ],
          );
        }
      }

      const nextNotes =
        command.notes !== undefined
          ? sanitizeOptionalText(command.notes, 'notes', MAX_VISIT_NOTES_LENGTH)
          : visit.notes;

      const nextStatus: VisitStatus = command.resetToProposed
        ? 'PROPOSED'
        : 'RESCHEDULED';

      // Privacy invariant: rescheduling revokes exactLocationRevealed & transfers turn to counterparty
      const nextState: VisitSnapshot = {
        ...visit,
        proposerId: userId,
        scheduledAt: command.scheduledAt,
        safeMeetSpotId: nextSpotId,
        customLocation: nextCustomLocation,
        notes: nextNotes,
        status: nextStatus,
        exactLocationRevealed: false,
        revealedPoint: null,
        confirmedAt: null,
        updatedAt: ctx.now,
        version: visit.version + 1,
      };

      const event = createDomainEvent(
        'VisitRescheduled',
        {
          visitId: visit.id,
          conversationId: visit.conversationId,
        },
        {
          now: ctx.now,
          aggregateType: 'Visit',
          aggregateId: visit.id,
          actorId: userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      const effects: VisitSideEffect[] = [
        {
          kind: 'CANCEL_VISIT_REMINDER',
          visitId: visit.id,
        },
        {
          kind: 'SET_DEAL_EXACT_LOCATION_REVEAL',
          conversationId: visit.conversationId,
          listingId: visit.listingId,
          revealed: false,
        },
        {
          kind: 'ENQUEUE_NOTIFICATION',
          userId: counterpartyId,
          notificationType: 'VISIT_UPDATED',
          visitId: visit.id,
        },
      ];

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'CANCEL': {
      const resolved = resolveActor(ctx);
      let actorId: string | undefined;
      const effects: VisitSideEffect[] = [
        {
          kind: 'CANCEL_VISIT_REMINDER',
          visitId: visit.id,
        },
        {
          kind: 'SET_DEAL_EXACT_LOCATION_REVEAL',
          conversationId: visit.conversationId,
          listingId: visit.listingId,
          revealed: false,
        },
      ];

      if (resolved.kind === 'SYSTEM_WORKER') {
        actorId = resolved.userId;
      } else {
        const participant = assertParticipantActor(visit, ctx);
        actorId = participant.userId;
        effects.push({
          kind: 'ENQUEUE_NOTIFICATION',
          userId: participant.counterpartyId,
          notificationType: 'VISIT_UPDATED',
          visitId: visit.id,
        });
      }

      const cleanReason = sanitizeOptionalText(
        command.reason,
        'reason',
        MAX_CANCEL_REASON_LENGTH,
      );

      // Privacy invariant: cancelling revokes exactLocationRevealed immediately
      const nextState: VisitSnapshot = {
        ...visit,
        status: 'CANCELLED',
        cancelReason: cleanReason,
        exactLocationRevealed: false,
        revealedPoint: null,
        cancelledAt: ctx.now,
        updatedAt: ctx.now,
        version: visit.version + 1,
      };

      const event = createDomainEvent(
        'VisitCancelled',
        {
          visitId: visit.id,
          status: 'CANCELLED',
        },
        {
          now: ctx.now,
          aggregateType: 'Visit',
          aggregateId: visit.id,
          ...(actorId !== undefined ? { actorId } : {}),
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'COMPLETE':
    case 'NO_SHOW': {
      if (visit.status !== 'CONFIRMED') {
        throw DomainError.invalidTransition(
          `Only a CONFIRMED visit can be completed or marked NO_SHOW (current: ${visit.status})`,
        );
      }

      const { userId } = assertParticipantActor(visit, ctx);
      const outcome: VisitCompletionOutcome =
        command.type === 'NO_SHOW'
          ? 'NO_SHOW'
          : (command.outcome ?? 'COMPLETED');

      const nextNotes =
        command.notes !== undefined
          ? sanitizeOptionalText(command.notes, 'notes', MAX_VISIT_NOTES_LENGTH)
          : visit.notes;

      const nextState: VisitSnapshot = {
        ...visit,
        status: outcome,
        notes: nextNotes,
        exactLocationRevealed: false,
        revealedPoint: null,
        completedAt: outcome === 'COMPLETED' ? ctx.now : null,
        updatedAt: ctx.now,
        version: visit.version + 1,
      };

      const event =
        outcome === 'COMPLETED'
          ? createDomainEvent(
              'VisitCompleted',
              { visitId: visit.id },
              {
                now: ctx.now,
                aggregateType: 'Visit',
                aggregateId: visit.id,
                actorId: userId,
                ...(ctx.requestId !== undefined
                  ? { requestId: ctx.requestId }
                  : {}),
              },
            )
          : createDomainEvent(
              'VisitNoShow',
              { visitId: visit.id },
              {
                now: ctx.now,
                aggregateType: 'Visit',
                aggregateId: visit.id,
                actorId: userId,
                ...(ctx.requestId !== undefined
                  ? { requestId: ctx.requestId }
                  : {}),
              },
            );

      const effects: VisitSideEffect[] = [
        {
          kind: 'CANCEL_VISIT_REMINDER',
          visitId: visit.id,
        },
        {
          kind: 'SET_DEAL_EXACT_LOCATION_REVEAL',
          conversationId: visit.conversationId,
          listingId: visit.listingId,
          revealed: false,
        },
      ];

      if (outcome === 'COMPLETED') {
        effects.push({
          kind: 'SET_CONVERSATION_DEAL_STAGE',
          conversationId: visit.conversationId,
          dealStage: 'COMPLETED',
        });
      }

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }
  }
}
