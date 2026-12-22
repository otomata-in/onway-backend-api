import type { ListingStatus } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent } from '../events/DomainEvent.js';
import {
  assertActiveUser,
  assertModeratorOrAdmin,
  assertValidClock,
  createTransitionResult,
  type MachineContext,
  type TransitionResult,
} from './types.js';

export type QuestionStatus = 'OPEN' | 'ANSWERED' | 'HIDDEN';

export const MAX_QUESTION_LENGTH = 500;
export const MAX_ANSWER_LENGTH = 1000;

export interface QuestionSnapshot {
  readonly id: string;
  readonly listingId: string;
  readonly listingSellerId: string;
  readonly askerId: string;
  readonly body: string;
  readonly answer: string | null;
  readonly status: QuestionStatus;
  readonly answeredAt: Date | null;
  readonly hiddenById: string | null;
  readonly hiddenReason: string | null;
  readonly version: number;
}

export type QuestionSideEffect =
  | { readonly kind: 'NOTIFY_SELLER_QUESTION'; readonly sellerId: string; readonly listingId: string; readonly questionId: string }
  | { readonly kind: 'NOTIFY_ASKER_ANSWERED'; readonly askerId: string; readonly listingId: string; readonly questionId: string };

export interface AskQuestionInput {
  readonly id: string;
  readonly listingId: string;
  readonly listingSellerId: string;
  readonly listingStatus: ListingStatus;
  readonly askerId: string;
  readonly body: string;
}

export type QuestionCommand =
  | { readonly type: 'ANSWER'; readonly answer: string }
  | { readonly type: 'HIDE'; readonly reason?: string };

function validateTextBound(
  raw: string,
  field: 'body' | 'answer',
  maxLength: number,
): string {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    throw DomainError.validation(`${field} must not be empty`, [
      { field, issue: 'required', message: `${field} is required` },
    ]);
  }
  if (trimmed.length > maxLength) {
    throw DomainError.validation(`${field} must be at most ${maxLength} characters`, [
      { field, issue: 'too_long', message: `${field} exceeds ${maxLength} characters` },
    ]);
  }
  return trimmed;
}

/**
 * Pure factory creating an `OPEN` public listing question.
 */
export function askQuestion(
  input: AskQuestionInput,
  ctx: MachineContext,
): TransitionResult<QuestionSnapshot, QuestionSideEffect> {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.askerId) {
    throw DomainError.forbidden('Authenticated actor must match askerId');
  }

  if (input.askerId === input.listingSellerId) {
    throw DomainError.forbidden('Sellers cannot ask a question on their own listing');
  }

  if (input.listingStatus !== 'ACTIVE' && input.listingStatus !== 'RESERVED') {
    throw DomainError.invalidTransition(
      `Questions cannot be asked on a listing in status ${input.listingStatus}`,
    );
  }

  const cleanBody = validateTextBound(input.body, 'body', MAX_QUESTION_LENGTH);

  const snapshot: QuestionSnapshot = {
    id: input.id,
    listingId: input.listingId,
    listingSellerId: input.listingSellerId,
    askerId: input.askerId,
    body: cleanBody,
    answer: null,
    status: 'OPEN',
    answeredAt: null,
    hiddenById: null,
    hiddenReason: null,
    version: 1,
  };

  const event = createDomainEvent(
    'QuestionAsked',
    { questionId: snapshot.id, listingId: snapshot.listingId },
    {
      now: ctx.now,
      aggregateType: 'ListingQuestion',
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
        kind: 'NOTIFY_SELLER_QUESTION',
        sellerId: snapshot.listingSellerId,
        listingId: snapshot.listingId,
        questionId: snapshot.id,
      },
    ],
  });
}

/**
 * Pure state machine transitioning `QuestionSnapshot`:
 * `OPEN -> ANSWERED | HIDDEN`
 */
export function transitionQuestion(
  question: QuestionSnapshot,
  command: QuestionCommand,
  ctx: MachineContext,
): TransitionResult<QuestionSnapshot, QuestionSideEffect> {
  assertValidClock(ctx.now);

  if (question.status !== 'OPEN') {
    throw DomainError.invalidTransition(
      `Question in status ${question.status} cannot handle command ${command.type}`,
    );
  }

  switch (command.type) {
    case 'ANSWER': {
      const actor = assertActiveUser(ctx);
      if (actor.userId !== question.listingSellerId) {
        throw DomainError.forbidden('Only the listing owner can answer this question');
      }

      const cleanAnswer = validateTextBound(command.answer, 'answer', MAX_ANSWER_LENGTH);

      const nextState: QuestionSnapshot = {
        ...question,
        answer: cleanAnswer,
        status: 'ANSWERED',
        answeredAt: ctx.now,
        version: question.version + 1,
      };

      const event = createDomainEvent(
        'QuestionAnswered',
        { questionId: question.id, listingId: question.listingId },
        {
          now: ctx.now,
          aggregateType: 'ListingQuestion',
          aggregateId: question.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [
          {
            kind: 'NOTIFY_ASKER_ANSWERED',
            askerId: question.askerId,
            listingId: question.listingId,
            questionId: question.id,
          },
        ],
      });
    }

    case 'HIDE': {
      const actor = assertActiveUser(ctx);
      if (actor.userId !== question.listingSellerId) {
        assertModeratorOrAdmin(actor);
      }

      const nextState: QuestionSnapshot = {
        ...question,
        status: 'HIDDEN',
        hiddenById: actor.userId,
        hiddenReason: command.reason?.trim() || 'HIDDEN_BY_OWNER_OR_MOD',
        version: question.version + 1,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }
  }
}
