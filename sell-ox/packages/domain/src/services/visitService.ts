import type {
  ConversationStatus,
  DealStage,
  ListingStatus,
  LocationPrecision,
  VisitCompletionOutcome,
  VisitCustomLocationDto,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';
import type { GeoPoint } from '../guards/locationPrivacy.js';
import type { MachineContext } from '../machines/types.js';
import {
  proposeVisit,
  transitionVisit,
  type VisitSideEffect,
  type VisitSnapshot,
} from '../machines/visitMachine.js';

export interface VisitConversationContext {
  readonly id: string;
  readonly listingId: string;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly status: ConversationStatus;
  readonly dealStage: DealStage;
}

export interface VisitListingContext {
  readonly id: string;
  readonly sellerId: string;
  readonly status: ListingStatus;
  readonly exactLocation?: GeoPoint | null;
  readonly locationPrecision?: LocationPrecision;
}

export interface SafeMeetSpotContext {
  readonly id: string;
  readonly enabled: boolean;
  readonly point: GeoPoint;
}

export interface ProposeVisitServiceInput {
  readonly id?: string;
  readonly conversationId: string;
  readonly proposerId: string;
  readonly scheduledAt: Date;
  readonly safeMeetSpotId?: string | null;
  readonly customLocation?: VisitCustomLocationDto | null;
  readonly notes?: string | null;
  readonly minLeadMinutes?: number;
}

export interface ConfirmVisitServiceInput {
  readonly visitId: string;
  readonly note?: string | null;
  readonly revealExactLocation?: boolean;
  readonly revealedPoint?: GeoPoint | null;
  readonly expectedVersion?: number;
}

export interface RescheduleVisitServiceInput {
  readonly visitId: string;
  readonly scheduledAt: Date;
  readonly safeMeetSpotId?: string | null;
  readonly customLocation?: VisitCustomLocationDto | null;
  readonly notes?: string | null;
  readonly resetToProposed?: boolean;
  readonly minLeadMinutes?: number;
  readonly expectedVersion?: number;
}

export interface CancelVisitServiceInput {
  readonly visitId: string;
  readonly reason?: string | null;
  readonly expectedVersion?: number;
}

export interface CompleteVisitServiceInput {
  readonly visitId: string;
  readonly outcome?: VisitCompletionOutcome;
  readonly notes?: string | null;
  readonly expectedVersion?: number;
}

export interface VisitServiceResult {
  readonly visit: VisitSnapshot;
  readonly events: readonly DomainEvent[];
  readonly effects: readonly VisitSideEffect[];
}

/**
 * Unit-of-work transactional repository port for `VisitService` (`P3-DOM-01`, `10 §8`).
 * Implementations should lock conversation/visit rows `FOR UPDATE` and enforce CAS on `version`.
 */
export interface VisitTx {
  findConversationForUpdate(
    conversationId: string,
  ): Promise<VisitConversationContext | null>;
  findListingById(listingId: string): Promise<VisitListingContext | null>;
  findSafeMeetSpotById(spotId: string): Promise<SafeMeetSpotContext | null>;
  findOpenVisitForConversation(
    conversationId: string,
  ): Promise<VisitSnapshot | null>;
  findVisitForUpdate(visitId: string): Promise<VisitSnapshot | null>;
  createVisit(snapshot: VisitSnapshot): Promise<VisitSnapshot>;
  updateVisitWithCas(
    visitId: string,
    expectedVersion: number,
    next: VisitSnapshot,
  ): Promise<VisitSnapshot | null>;
  updateConversationVisitState?(input: {
    readonly conversationId: string;
    readonly dealStage?: DealStage;
    readonly exactLocationRevealedToBuyer?: boolean;
    readonly now: Date;
  }): Promise<void>;
}

export interface VisitRepository {
  runInTransaction<T>(fn: (tx: VisitTx) => Promise<T>): Promise<T>;
}

export interface VisitServiceDeps {
  readonly repo: VisitRepository;
  readonly generateId?: () => string;
}

function defaultId(): string {
  return globalThis.crypto.randomUUID();
}

function assertVersionMatches(
  current: VisitSnapshot,
  expectedVersion?: number,
): void {
  if (expectedVersion !== undefined && current.version !== expectedVersion) {
    throw DomainError.conflict(
      `Visit version conflict: expected ${expectedVersion}, found ${current.version}`,
    );
  }
}

function assertConversationOpen(conversation: VisitConversationContext): void {
  if (conversation.status !== 'OPEN') {
    throw DomainError.invalidTransition(
      `Visits require an OPEN conversation (current: ${conversation.status})`,
    );
  }
}

async function assertEnabledSafeMeetSpot(
  tx: VisitTx,
  safeMeetSpotId?: string | null,
): Promise<void> {
  const trimmed = safeMeetSpotId?.trim();
  if (!trimmed) {
    return;
  }

  const spot = await tx.findSafeMeetSpotById(trimmed);
  if (!spot) {
    throw DomainError.notFound(`SafeMeetSpot "${trimmed}" not found`);
  }
  if (!spot.enabled) {
    throw DomainError.validation(
      `SafeMeetSpot "${trimmed}" is currently disabled`,
      [
        {
          field: 'safeMeetSpotId',
          issue: 'spot_disabled',
          message: 'Selected SafeMeetSpot is not enabled',
        },
      ],
    );
  }
}

async function applyConversationEffects(
  tx: VisitTx,
  effects: readonly VisitSideEffect[],
  conversationId: string,
  now: Date,
): Promise<void> {
  if (!tx.updateConversationVisitState) {
    return;
  }

  let nextDealStage: DealStage | undefined;
  let nextReveal: boolean | undefined;

  for (const effect of effects) {
    if (effect.kind === 'SET_CONVERSATION_DEAL_STAGE') {
      nextDealStage = effect.dealStage;
    } else if (effect.kind === 'SET_DEAL_EXACT_LOCATION_REVEAL') {
      nextReveal = effect.revealed;
    }
  }

  if (nextDealStage !== undefined || nextReveal !== undefined) {
    await tx.updateConversationVisitState({
      conversationId,
      ...(nextDealStage !== undefined ? { dealStage: nextDealStage } : {}),
      ...(nextReveal !== undefined
        ? { exactLocationRevealedToBuyer: nextReveal }
        : {}),
      now,
    });
  }
}

/**
 * Transactional Visit Scheduling & Turn-Taking Service (`P3-DOM-01`, `10 §8`, `10 §19`).
 *
 * Wraps the pure `visitMachine` inside an injectable unit-of-work transaction port,
 * enforcing single open visit per conversation, enabled `SafeMeetSpot` validation,
 * CAS optimistic locking, deal-stage synchronization, and `CONFIRMED`-only exact location reveal.
 */
export class VisitService {
  private readonly repo: VisitRepository;
  private readonly generateId: () => string;

  constructor(deps: VisitServiceDeps) {
    this.repo = deps.repo;
    this.generateId = deps.generateId ?? defaultId;
  }

  public proposeVisit(
    input: ProposeVisitServiceInput,
    ctx: MachineContext,
  ): Promise<VisitServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const conversation = await tx.findConversationForUpdate(
        input.conversationId,
      );
      if (!conversation) {
        throw DomainError.notFound(
          `Conversation "${input.conversationId}" not found`,
        );
      }
      assertConversationOpen(conversation);

      const listing = await tx.findListingById(conversation.listingId);
      if (!listing) {
        throw DomainError.notFound(
          `Listing "${conversation.listingId}" not found`,
        );
      }
      if (listing.status !== 'ACTIVE' && listing.status !== 'RESERVED') {
        throw DomainError.invalidTransition(
          `Visits can only be proposed on ACTIVE or RESERVED listings (current: ${listing.status})`,
        );
      }

      const existingOpen = await tx.findOpenVisitForConversation(
        conversation.id,
      );
      if (existingOpen) {
        throw DomainError.conflict(
          'An open visit already exists for this conversation',
          { messageKey: 'errors.visit_already_open' },
        );
      }

      await assertEnabledSafeMeetSpot(tx, input.safeMeetSpotId);

      const transition = proposeVisit(
        {
          id: input.id ?? this.generateId(),
          conversationId: conversation.id,
          listingId: listing.id,
          buyerId: conversation.buyerId,
          sellerId: conversation.sellerId,
          proposerId: input.proposerId,
          scheduledAt: input.scheduledAt,
          ...(input.safeMeetSpotId !== undefined
            ? { safeMeetSpotId: input.safeMeetSpotId }
            : {}),
          ...(input.customLocation !== undefined
            ? { customLocation: input.customLocation }
            : {}),
          ...(listing.exactLocation !== undefined
            ? { exactListingPoint: listing.exactLocation }
            : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.minLeadMinutes !== undefined
            ? { minLeadMinutes: input.minLeadMinutes }
            : {}),
        },
        ctx,
      );

      const saved = await tx.createVisit(transition.state);
      return {
        visit: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public confirmVisit(
    input: ConfirmVisitServiceInput,
    ctx: MachineContext,
  ): Promise<VisitServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findVisitForUpdate(input.visitId);
      if (!current) {
        throw DomainError.notFound(`Visit "${input.visitId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const conversation = await tx.findConversationForUpdate(
        current.conversationId,
      );
      if (!conversation) {
        throw DomainError.notFound(
          `Conversation "${current.conversationId}" not found`,
        );
      }
      assertConversationOpen(conversation);

      const transition = transitionVisit(
        current,
        {
          type: 'CONFIRM',
          ...(input.note !== undefined ? { note: input.note } : {}),
          ...(input.revealExactLocation !== undefined
            ? { revealExactLocation: input.revealExactLocation }
            : {}),
          ...(input.revealedPoint !== undefined
            ? { revealedPoint: input.revealedPoint }
            : {}),
        },
        ctx,
      );

      const saved = await tx.updateVisitWithCas(
        current.id,
        current.version,
        transition.state,
      );
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating visit ${current.id} at version ${current.version}`,
        );
      }

      await applyConversationEffects(
        tx,
        transition.effects,
        current.conversationId,
        ctx.now,
      );

      return {
        visit: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public rescheduleVisit(
    input: RescheduleVisitServiceInput,
    ctx: MachineContext,
  ): Promise<VisitServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findVisitForUpdate(input.visitId);
      if (!current) {
        throw DomainError.notFound(`Visit "${input.visitId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const conversation = await tx.findConversationForUpdate(
        current.conversationId,
      );
      if (!conversation) {
        throw DomainError.notFound(
          `Conversation "${current.conversationId}" not found`,
        );
      }
      assertConversationOpen(conversation);

      await assertEnabledSafeMeetSpot(tx, input.safeMeetSpotId);

      const transition = transitionVisit(
        current,
        {
          type: 'RESCHEDULE',
          scheduledAt: input.scheduledAt,
          ...(input.safeMeetSpotId !== undefined
            ? { safeMeetSpotId: input.safeMeetSpotId }
            : {}),
          ...(input.customLocation !== undefined
            ? { customLocation: input.customLocation }
            : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.resetToProposed !== undefined
            ? { resetToProposed: input.resetToProposed }
            : {}),
          ...(input.minLeadMinutes !== undefined
            ? { minLeadMinutes: input.minLeadMinutes }
            : {}),
        },
        ctx,
      );

      const saved = await tx.updateVisitWithCas(
        current.id,
        current.version,
        transition.state,
      );
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating visit ${current.id} at version ${current.version}`,
        );
      }

      await applyConversationEffects(
        tx,
        transition.effects,
        current.conversationId,
        ctx.now,
      );

      return {
        visit: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public cancelVisit(
    input: CancelVisitServiceInput,
    ctx: MachineContext,
  ): Promise<VisitServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findVisitForUpdate(input.visitId);
      if (!current) {
        throw DomainError.notFound(`Visit "${input.visitId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionVisit(
        current,
        {
          type: 'CANCEL',
          ...(input.reason !== undefined ? { reason: input.reason } : {}),
        },
        ctx,
      );

      const saved = await tx.updateVisitWithCas(
        current.id,
        current.version,
        transition.state,
      );
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating visit ${current.id} at version ${current.version}`,
        );
      }

      await applyConversationEffects(
        tx,
        transition.effects,
        current.conversationId,
        ctx.now,
      );

      return {
        visit: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public completeVisit(
    input: CompleteVisitServiceInput,
    ctx: MachineContext,
  ): Promise<VisitServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findVisitForUpdate(input.visitId);
      if (!current) {
        throw DomainError.notFound(`Visit "${input.visitId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionVisit(
        current,
        {
          type: 'COMPLETE',
          ...(input.outcome !== undefined ? { outcome: input.outcome } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        },
        ctx,
      );

      const saved = await tx.updateVisitWithCas(
        current.id,
        current.version,
        transition.state,
      );
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating visit ${current.id} at version ${current.version}`,
        );
      }

      await applyConversationEffects(
        tx,
        transition.effects,
        current.conversationId,
        ctx.now,
      );

      return {
        visit: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }
}
