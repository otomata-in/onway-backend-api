import type { UserRole, UserStatus } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';

/**
 * Canonical actor taxonomy (`10_DOMAIN_LIFECYCLES.md §0 #2`, `§22.3`).
 */
export type ActorKind =
  | 'USER'
  | 'MODERATOR'
  | 'ADMIN'
  | 'SYSTEM_WORKER'
  | 'PAYMENT_GATEWAY'
  | 'MCP_CLIENT';

export interface ActorContext {
  readonly kind: ActorKind;
  readonly userId?: string;
  readonly role?: UserRole;
  readonly userStatus?: UserStatus;
  readonly phoneVerified?: boolean;
  readonly govtIdVerified?: boolean;
  readonly trustScore?: number;
  readonly isPro?: boolean;
  readonly accountCreatedAt?: Date;
}

/**
 * Pure execution context injected into every `@sellox/domain` state machine.
 *
 * Strictly zero ambient wall-clock, PRNG, or environment reads:
 * callers supply `now: Date` and optional actor / request tracing metadata.
 * Supports both flat `actorId` / `actorRole` fields and nested `actor: ActorContext`
 * (`10_DOMAIN_LIFECYCLES.md §22.3`).
 */
export interface MachineContext {
  readonly now: Date;
  readonly actorId?: string;
  readonly actorRole?: UserRole;
  readonly actorStatus?: UserStatus;
  readonly actorKind?: ActorKind;
  readonly actor?: ActorContext;
  readonly requestId?: string;
}

export type TransitionContext = MachineContext;

/**
 * Declarative side-effect descriptor returned by pure domain transitions
 * so outer persistence / queue / realtime adapters can execute them post-commit.
 */
export interface DomainSideEffect {
  readonly kind: string;
  readonly [key: string]: unknown;
}

/**
 * Immutable pure state transition result.
 *
 * Exposes `state` (and alias `nextState` per `10 §22.3`), `events`,
 * `effects` (and alias `sideEffects` per `10 §22.3`), plus optional `rejection`
 * when a failure itself must first commit a durable security mutation
 * (e.g., incrementing OTP `attempts` -> `OTP_LOCKED` or revoking a compromised
 * `RefreshTokenFamily` -> `REUSE_COMPROMISED` before returning `401`/`429`).
 */
export interface TransitionResult<
  TState,
  TEffect = DomainSideEffect,
  TEvent = DomainEvent,
> {
  readonly state: TState;
  readonly nextState: TState;
  readonly events: readonly TEvent[];
  readonly effects: readonly TEffect[];
  readonly sideEffects: readonly TEffect[];
  readonly rejection?: DomainError;
}

export interface CreateTransitionResultInput<
  TState,
  TEffect = DomainSideEffect,
  TEvent = DomainEvent,
> {
  readonly state: TState;
  readonly events?: readonly TEvent[];
  readonly effects?: readonly TEffect[];
  readonly rejection?: DomainError;
}

export function assertValidClock(now: Date): void {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw DomainError.validation('MachineContext.now must be a valid Date instance', [
      { field: 'now', issue: 'invalid_date', message: 'Valid UTC Date instance is required' },
    ]);
  }
}

export function resolveActor(ctx: MachineContext): ActorContext {
  if (ctx.actor) {
    return ctx.actor;
  }

  const role = ctx.actorRole;
  const inferredKind: ActorKind =
    ctx.actorKind ??
    (role === 'ADMIN'
      ? 'ADMIN'
      : role === 'MODERATOR'
        ? 'MODERATOR'
        : ctx.actorId !== undefined
          ? 'USER'
          : 'SYSTEM_WORKER');

  return {
    kind: inferredKind,
    ...(ctx.actorId !== undefined ? { userId: ctx.actorId } : {}),
    ...(role !== undefined ? { role } : {}),
    ...(ctx.actorStatus !== undefined ? { userStatus: ctx.actorStatus } : { userStatus: 'ACTIVE' }),
  };
}

export function assertActiveUser(
  ctxOrActor: MachineContext | ActorContext,
): ActorContext & { readonly userId: string } {
  const actor = 'now' in ctxOrActor ? resolveActor(ctxOrActor) : ctxOrActor;
  const status = actor.userStatus ?? 'ACTIVE';
  if (!actor.userId || status !== 'ACTIVE') {
    throw DomainError.forbidden('Active user account required');
  }
  return actor as ActorContext & { readonly userId: string };
}

export function assertModeratorOrAdmin(
  ctxOrActor: MachineContext | ActorContext,
): ActorContext & { readonly userId: string; readonly role: 'MODERATOR' | 'ADMIN' } {
  const actor = assertActiveUser(ctxOrActor);
  const role = actor.role ?? (actor.kind === 'ADMIN' ? 'ADMIN' : actor.kind === 'MODERATOR' ? 'MODERATOR' : 'USER');
  if (role !== 'MODERATOR' && role !== 'ADMIN') {
    throw DomainError.forbidden('Moderator or Admin role required');
  }
  return { ...actor, role };
}

export function assertAdmin(
  ctxOrActor: MachineContext | ActorContext,
): ActorContext & { readonly userId: string; readonly role: 'ADMIN' } {
  const actor = assertActiveUser(ctxOrActor);
  const role = actor.role ?? (actor.kind === 'ADMIN' ? 'ADMIN' : 'USER');
  if (role !== 'ADMIN') {
    throw DomainError.forbidden('Admin role required');
  }
  return { ...actor, role };
}

export function createTransitionResult<
  TState extends object,
  TEffect = DomainSideEffect,
  TEvent = DomainEvent,
>(
  input: CreateTransitionResultInput<TState, TEffect, TEvent>,
): TransitionResult<TState, TEffect, TEvent> {
  const frozenState = Object.freeze({ ...input.state });
  const frozenEvents = Object.freeze([...(input.events ?? [])]);
  const frozenEffects = Object.freeze([...(input.effects ?? [])]);

  return Object.freeze({
    state: frozenState,
    nextState: frozenState,
    events: frozenEvents,
    effects: frozenEffects,
    sideEffects: frozenEffects,
    ...(input.rejection !== undefined ? { rejection: input.rejection } : {}),
  });
}
