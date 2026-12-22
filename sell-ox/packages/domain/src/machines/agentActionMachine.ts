import { TTLS } from '@sellox/config';
import type { AgentActionKind, AgentActionStatus, NotificationType } from '@sellox/contracts';
import { DomainError, isDomainError } from '../errors/DomainError.js';
import { createDomainEvent } from '../events/DomainEvent.js';
import {
  assertPayloadDigestMatches,
  computePayloadDigest,
} from '../guards/agentDigest.js';
import {
  assertActiveUser,
  assertValidClock,
  createTransitionResult,
  type MachineContext,
  type TransitionResult,
} from './types.js';

const MS_PER_HOUR = 3_600_000;

/** Canonical HITL `AgentAction` expiration window (`24h` per `00 §14`). */
export const AGENT_ACTION_EXPIRY_HOURS = TTLS.AGENT_ACTION_HOURS;

export interface AgentActionSnapshot {
  readonly id: string;
  readonly userId: string;
  readonly kind: AgentActionKind;
  readonly status: AgentActionStatus;
  readonly payload: Readonly<Record<string, unknown>>;
  readonly payloadDigest: string;
  readonly editableFields: readonly string[];
  readonly expiresAt: Date;
  readonly approvedAt: Date | null;
  readonly executedAt: Date | null;
  readonly failureReason: string | null;
  readonly version: number;
}

export type AgentActionSideEffect =
  | { readonly kind: 'EMIT_SOCKET_AGENT_ACTION_UPDATED'; readonly actionId: string; readonly userId: string; readonly status: AgentActionStatus }
  | { readonly kind: 'ENQUEUE_NOTIFICATION'; readonly userId: string; readonly notificationType: Extract<NotificationType, 'AGENT_ACTION_PENDING' | 'AGENT_ACTION_RESULT'>; readonly actionId: string }
  | { readonly kind: 'EXECUTE_AGENT_ACTION'; readonly actionId: string; readonly actionKind: AgentActionKind; readonly payloadDigest: string };

export interface CreateAgentActionInput {
  readonly id: string;
  readonly userId: string;
  readonly kind: AgentActionKind;
  readonly payload: Readonly<Record<string, unknown>>;
  readonly editableFields?: readonly string[];
  readonly expiryHours?: number;
}

export type AgentActionCommand =
  | {
      readonly type: 'EDIT_FIELDS';
      readonly patch: Readonly<Record<string, unknown>>;
    }
  | {
      readonly type: 'BEGIN_EXECUTE';
      readonly expectedDigest?: string;
    }
  | {
      readonly type: 'COMPLETE';
    }
  | {
      readonly type: 'FAIL';
      readonly reason: string;
    }
  | {
      readonly type: 'REJECT';
    }
  | {
      readonly type: 'EXPIRE';
    };

function assertActionOwner(action: AgentActionSnapshot, ctx: MachineContext) {
  const actor = assertActiveUser(ctx);
  if (actor.userId !== action.userId) {
    throw DomainError.forbidden('Only the owning user can manage this agent action');
  }
  return actor;
}

function isActionExpired(action: Pick<AgentActionSnapshot, 'expiresAt'>, now: Date): boolean {
  return now.getTime() >= action.expiresAt.getTime();
}

/**
 * Pure factory creating a `PENDING` HITL `AgentAction` with deterministic SHA-256 `payloadDigest`.
 */
export function createAgentAction(
  input: CreateAgentActionInput,
  ctx: MachineContext,
): TransitionResult<AgentActionSnapshot, AgentActionSideEffect> {
  assertValidClock(ctx.now);
  const frozenPayload = Object.freeze({ ...input.payload });
  const payloadDigest = computePayloadDigest(frozenPayload);
  const expiryHours = input.expiryHours ?? AGENT_ACTION_EXPIRY_HOURS;
  const expiresAt = new Date(ctx.now.getTime() + expiryHours * MS_PER_HOUR);

  const snapshot: AgentActionSnapshot = {
    id: input.id,
    userId: input.userId,
    kind: input.kind,
    status: 'PENDING',
    payload: frozenPayload,
    payloadDigest,
    editableFields: Object.freeze([...(input.editableFields ?? [])]),
    expiresAt,
    approvedAt: null,
    executedAt: null,
    failureReason: null,
    version: 1,
  };

  const event = createDomainEvent(
    'AgentActionCreated',
    {
      actionId: snapshot.id,
      userId: snapshot.userId,
      kind: snapshot.kind,
    },
    {
      now: ctx.now,
      aggregateType: 'AgentAction',
      aggregateId: snapshot.id,
      actorId: ctx.actorId ?? ctx.actor?.userId,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: snapshot,
    events: [event],
    effects: [
      {
        kind: 'EMIT_SOCKET_AGENT_ACTION_UPDATED',
        actionId: snapshot.id,
        userId: snapshot.userId,
        status: 'PENDING',
      },
      {
        kind: 'ENQUEUE_NOTIFICATION',
        userId: snapshot.userId,
        notificationType: 'AGENT_ACTION_PENDING',
        actionId: snapshot.id,
      },
    ],
  });
}

/**
 * Pure state machine for HITL `AgentAction`:
 * `PENDING -> EXECUTING -> EXECUTED | FAILED`
 * `PENDING -> REJECTED | EXPIRED | FAILED (on digest mismatch)`
 */
export function transitionAgentAction(
  action: AgentActionSnapshot,
  command: AgentActionCommand,
  ctx: MachineContext,
): TransitionResult<AgentActionSnapshot, AgentActionSideEffect> {
  assertValidClock(ctx.now);

  switch (command.type) {
    case 'EDIT_FIELDS': {
      assertActionOwner(action, ctx);
      if (action.status !== 'PENDING') {
        throw DomainError.invalidTransition(
          `Cannot edit agent action in status ${action.status}`,
        );
      }
      if (isActionExpired(action, ctx.now)) {
        throw DomainError.invalidTransition('AgentAction has expired');
      }

      const patchKeys = Object.keys(command.patch);
      const disallowed = patchKeys.filter((k) => !action.editableFields.includes(k));
      if (disallowed.length > 0) {
        throw DomainError.validation(
          `Fields not editable on this agent action: ${disallowed.join(', ')}`,
          disallowed.map((field) => ({
            field,
            issue: 'field_not_editable',
            message: `Field "${field}" is immutable on this AgentAction`,
          })),
        );
      }

      const nextPayload = Object.freeze({ ...action.payload, ...command.patch });
      const nextDigest = computePayloadDigest(nextPayload);

      const nextState: AgentActionSnapshot = {
        ...action,
        payload: nextPayload,
        payloadDigest: nextDigest,
        version: action.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [
          {
            kind: 'EMIT_SOCKET_AGENT_ACTION_UPDATED',
            actionId: action.id,
            userId: action.userId,
            status: 'PENDING',
          },
        ],
      });
    }

    case 'BEGIN_EXECUTE': {
      const actor = assertActionOwner(action, ctx);
      if (action.status !== 'PENDING') {
        throw DomainError.invalidTransition(
          `Cannot begin execution from status ${action.status}`,
        );
      }
      if (isActionExpired(action, ctx.now)) {
        throw DomainError.invalidTransition('AgentAction has expired');
      }

      // Validate payload integrity against stored digest and optional caller-supplied expectedDigest.
      try {
        const computedDigest = computePayloadDigest(action.payload);
        assertPayloadDigestMatches(action.payloadDigest, computedDigest);
        if (command.expectedDigest !== undefined) {
          assertPayloadDigestMatches(command.expectedDigest, computedDigest);
        }
      } catch (err) {
        const rejection = isDomainError(err)
          ? err
          : DomainError.conflict('AgentAction payload digest mismatch');
        const failedState: AgentActionSnapshot = {
          ...action,
          status: 'FAILED',
          failureReason: 'PAYLOAD_DIGEST_MISMATCH',
          version: action.version + 1,
        };
        const failedEvent = createDomainEvent(
          'AgentActionFailed',
          {
            actionId: action.id,
            reason: 'PAYLOAD_DIGEST_MISMATCH',
          },
          {
            now: ctx.now,
            aggregateType: 'AgentAction',
            aggregateId: action.id,
            actorId: actor.userId,
            ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
          },
        );
        return createTransitionResult({
          state: failedState,
          events: [failedEvent],
          effects: [
            {
              kind: 'EMIT_SOCKET_AGENT_ACTION_UPDATED',
              actionId: action.id,
              userId: action.userId,
              status: 'FAILED',
            },
            {
              kind: 'ENQUEUE_NOTIFICATION',
              userId: action.userId,
              notificationType: 'AGENT_ACTION_RESULT',
              actionId: action.id,
            },
          ],
          rejection,
        });
      }

      const nextState: AgentActionSnapshot = {
        ...action,
        status: 'EXECUTING',
        approvedAt: ctx.now,
        version: action.version + 1,
      };

      const approvedEvent = createDomainEvent(
        'AgentActionApproved',
        { actionId: action.id },
        {
          now: ctx.now,
          aggregateType: 'AgentAction',
          aggregateId: action.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [approvedEvent],
        effects: [
          {
            kind: 'EXECUTE_AGENT_ACTION',
            actionId: action.id,
            actionKind: action.kind,
            payloadDigest: action.payloadDigest,
          },
          {
            kind: 'EMIT_SOCKET_AGENT_ACTION_UPDATED',
            actionId: action.id,
            userId: action.userId,
            status: 'EXECUTING',
          },
        ],
      });
    }

    case 'COMPLETE': {
      if (action.status !== 'EXECUTING') {
        throw DomainError.invalidTransition(
          `Cannot complete agent action from status ${action.status}`,
        );
      }

      const nextState: AgentActionSnapshot = {
        ...action,
        status: 'EXECUTED',
        executedAt: ctx.now,
        version: action.version + 1,
      };

      const event = createDomainEvent(
        'AgentActionExecuted',
        { actionId: action.id, status: 'EXECUTED' },
        {
          now: ctx.now,
          aggregateType: 'AgentAction',
          aggregateId: action.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          {
            kind: 'EMIT_SOCKET_AGENT_ACTION_UPDATED',
            actionId: action.id,
            userId: action.userId,
            status: 'EXECUTED',
          },
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: action.userId,
            notificationType: 'AGENT_ACTION_RESULT',
            actionId: action.id,
          },
        ],
      });
    }

    case 'FAIL': {
      if (action.status !== 'EXECUTING') {
        throw DomainError.invalidTransition(
          `Cannot fail agent action from status ${action.status}`,
        );
      }

      const reason = command.reason.trim() || 'EXECUTION_ERROR';
      const nextState: AgentActionSnapshot = {
        ...action,
        status: 'FAILED',
        failureReason: reason,
        version: action.version + 1,
      };

      const event = createDomainEvent(
        'AgentActionFailed',
        { actionId: action.id, reason },
        {
          now: ctx.now,
          aggregateType: 'AgentAction',
          aggregateId: action.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          {
            kind: 'EMIT_SOCKET_AGENT_ACTION_UPDATED',
            actionId: action.id,
            userId: action.userId,
            status: 'FAILED',
          },
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: action.userId,
            notificationType: 'AGENT_ACTION_RESULT',
            actionId: action.id,
          },
        ],
      });
    }

    case 'REJECT': {
      const actor = assertActionOwner(action, ctx);
      if (action.status !== 'PENDING') {
        throw DomainError.invalidTransition(
          `Cannot reject agent action from status ${action.status}`,
        );
      }

      const nextState: AgentActionSnapshot = {
        ...action,
        status: 'REJECTED',
        version: action.version + 1,
      };

      const event = createDomainEvent(
        'AgentActionRejected',
        { actionId: action.id },
        {
          now: ctx.now,
          aggregateType: 'AgentAction',
          aggregateId: action.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          {
            kind: 'EMIT_SOCKET_AGENT_ACTION_UPDATED',
            actionId: action.id,
            userId: action.userId,
            status: 'REJECTED',
          },
        ],
      });
    }

    case 'EXPIRE': {
      if (action.status !== 'PENDING') {
        throw DomainError.invalidTransition(
          `Cannot expire agent action from status ${action.status}`,
        );
      }
      if (!isActionExpired(action, ctx.now)) {
        throw DomainError.invalidTransition(
          'AgentAction has not reached its expiration timestamp yet',
        );
      }

      const nextState: AgentActionSnapshot = {
        ...action,
        status: 'EXPIRED',
        version: action.version + 1,
      };

      const event = createDomainEvent(
        'AgentActionExpired',
        { actionId: action.id },
        {
          now: ctx.now,
          aggregateType: 'AgentAction',
          aggregateId: action.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          {
            kind: 'EMIT_SOCKET_AGENT_ACTION_UPDATED',
            actionId: action.id,
            userId: action.userId,
            status: 'EXPIRED',
          },
        ],
      });
    }
  }
}
