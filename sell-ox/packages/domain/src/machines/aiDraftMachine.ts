import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent, type DomainEvent } from '../events/DomainEvent.js';
import {
  assertActiveUser,
  assertValidClock,
  createTransitionResult,
  type MachineContext,
  type TransitionResult,
} from './types.js';

export type AiDraftStatus = 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'APPLIED';

/** Maximum processing attempts allowed for an AI draft before retry cap blocks retries. */
export const AI_DRAFT_MAX_RETRIES = 3;

export interface BilingualListingSuggestion {
  readonly titleEn: string;
  readonly titleMl: string;
  readonly descriptionEn: string;
  readonly descriptionMl: string;
  readonly categoryKey?: string;
}

export interface AiDraftSnapshot {
  readonly id: string;
  readonly userId: string;
  readonly listingId: string | null;
  readonly status: AiDraftStatus;
  readonly attempts: number;
  readonly maxRetries: number;
  readonly suggestion: BilingualListingSuggestion | null;
  readonly failureReason: string | null;
  readonly appliedAt: Date | null;
  readonly version: number;
}

export type AiDraftSideEffect =
  | { readonly kind: 'ENQUEUE_AI_DRAFT_JOB'; readonly aiJobId: string; readonly userId: string }
  | { readonly kind: 'EMIT_SOCKET_AI_DRAFT_READY'; readonly aiJobId: string; readonly userId: string }
  | { readonly kind: 'APPLY_DRAFT_TO_LISTING'; readonly aiJobId: string; readonly listingId: string };

export interface CreateAiDraftInput {
  readonly id: string;
  readonly userId: string;
  readonly listingId?: string | null;
  readonly maxRetries?: number;
}

export type AiDraftCommand =
  | { readonly type: 'START_PROCESSING' }
  | { readonly type: 'COMPLETE'; readonly suggestion: BilingualListingSuggestion }
  | { readonly type: 'FAIL'; readonly reason: string }
  | { readonly type: 'APPLY'; readonly listingId: string };

function assertCompleteBilingualSuggestion(
  suggestion: BilingualListingSuggestion,
): BilingualListingSuggestion {
  const titleEn = suggestion.titleEn.trim();
  const titleMl = suggestion.titleMl.trim();
  const descriptionEn = suggestion.descriptionEn.trim();
  const descriptionMl = suggestion.descriptionMl.trim();

  const missing: string[] = [];
  if (titleEn.length === 0) missing.push('titleEn');
  if (titleMl.length === 0) missing.push('titleMl');
  if (descriptionEn.length === 0) missing.push('descriptionEn');
  if (descriptionMl.length === 0) missing.push('descriptionMl');

  if (missing.length > 0) {
    throw DomainError.validation(
      `AI draft suggestion is missing required bilingual fields: ${missing.join(', ')}`,
      missing.map((field) => ({
        field,
        issue: 'required',
        message: `${field} must be non-empty`,
      })),
    );
  }

  return Object.freeze({
    titleEn,
    titleMl,
    descriptionEn,
    descriptionMl,
    ...(suggestion.categoryKey !== undefined ? { categoryKey: suggestion.categoryKey } : {}),
  });
}

/**
 * Pure factory creating a `QUEUED` AI listing draft job.
 */
export function createAiDraft(
  input: CreateAiDraftInput,
  ctx: MachineContext,
): TransitionResult<AiDraftSnapshot, AiDraftSideEffect> {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.userId) {
    throw DomainError.forbidden('Cannot queue an AI draft for another user');
  }

  const snapshot: AiDraftSnapshot = {
    id: input.id,
    userId: input.userId,
    listingId: input.listingId ?? null,
    status: 'QUEUED',
    attempts: 0,
    maxRetries: input.maxRetries ?? AI_DRAFT_MAX_RETRIES,
    suggestion: null,
    failureReason: null,
    appliedAt: null,
    version: 1,
  };

  const event = createDomainEvent(
    'AiDraftQueued',
    { aiJobId: snapshot.id, userId: snapshot.userId },
    {
      now: ctx.now,
      aggregateType: 'AiJob',
      aggregateId: snapshot.id,
      actorId: actor.userId,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: snapshot,
    events: [event],
    effects: [{ kind: 'ENQUEUE_AI_DRAFT_JOB', aiJobId: snapshot.id, userId: snapshot.userId }],
  });
}

/**
 * Pure state machine transitioning `AiDraftSnapshot`:
 * `QUEUED -> PROCESSING -> COMPLETED | FAILED | APPLIED`
 */
export function transitionAiDraft(
  draft: AiDraftSnapshot,
  command: AiDraftCommand,
  ctx: MachineContext,
): TransitionResult<AiDraftSnapshot, AiDraftSideEffect> {
  assertValidClock(ctx.now);

  switch (command.type) {
    case 'START_PROCESSING': {
      if (draft.status !== 'QUEUED' && draft.status !== 'FAILED') {
        throw DomainError.invalidTransition(
          `Cannot start processing AI draft from status ${draft.status}`,
        );
      }

      if (draft.attempts >= draft.maxRetries) {
        throw DomainError.quotaExceeded(
          `AI draft retry cap (${draft.maxRetries}) reached`,
        );
      }

      const nextState: AiDraftSnapshot = {
        ...draft,
        status: 'PROCESSING',
        attempts: draft.attempts + 1,
        failureReason: null,
        version: draft.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'COMPLETE': {
      if (draft.status !== 'PROCESSING') {
        throw DomainError.invalidTransition(
          `Cannot complete AI draft from status ${draft.status}`,
        );
      }

      const validatedSuggestion = assertCompleteBilingualSuggestion(command.suggestion);

      const nextState: AiDraftSnapshot = {
        ...draft,
        status: 'COMPLETED',
        suggestion: validatedSuggestion,
        failureReason: null,
        version: draft.version + 1,
      };

      const event = createDomainEvent(
        'AiDraftReady',
        { aiJobId: draft.id, userId: draft.userId },
        {
          now: ctx.now,
          aggregateType: 'AiJob',
          aggregateId: draft.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'EMIT_SOCKET_AI_DRAFT_READY', aiJobId: draft.id, userId: draft.userId },
        ],
      });
    }

    case 'FAIL': {
      if (draft.status !== 'PROCESSING') {
        throw DomainError.invalidTransition(
          `Cannot fail AI draft from status ${draft.status}`,
        );
      }

      const nextState: AiDraftSnapshot = {
        ...draft,
        status: 'FAILED',
        failureReason: command.reason.trim() || 'AI_PROCESSING_ERROR',
        version: draft.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'APPLY': {
      const actor = assertActiveUser(ctx);
      if (actor.userId !== draft.userId) {
        throw DomainError.forbidden('Only the draft owner can apply this AI draft');
      }

      if (draft.status !== 'COMPLETED') {
        throw DomainError.invalidTransition(
          `Cannot apply AI draft from status ${draft.status}`,
        );
      }

      const nextState: AiDraftSnapshot = {
        ...draft,
        status: 'APPLIED',
        listingId: command.listingId,
        appliedAt: ctx.now,
        version: draft.version + 1,
      };

      const event: DomainEvent = createDomainEvent(
        'AiDraftApplied',
        { aiJobId: draft.id, listingId: command.listingId },
        {
          now: ctx.now,
          aggregateType: 'AiJob',
          aggregateId: draft.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          { kind: 'APPLY_DRAFT_TO_LISTING', aiJobId: draft.id, listingId: command.listingId },
        ],
      });
    }
  }
}
