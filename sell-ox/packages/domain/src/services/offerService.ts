import type { ListingStatus } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';
import type { OfferAmountBounds } from '../guards/offerGuards.js';
import {
  createOffer,
  transitionOffer,
  type OfferSideEffect,
  type OfferSnapshot,
} from '../machines/offerMachine.js';
import type { MachineContext } from '../machines/types.js';

export interface OfferListingContext {
  readonly id: string;
  readonly sellerId: string;
  readonly status: ListingStatus;
  readonly priceInr: number;
}

export interface OfferConversationContext {
  readonly id: string;
  readonly listingId: string;
  readonly buyerId: string;
  readonly sellerId: string;
}

export interface SubmitOfferServiceInput {
  readonly id?: string;
  readonly listingId: string;
  readonly conversationId: string;
  readonly buyerId: string;
  readonly amountInr: number;
  readonly exchangeNote?: string | null;
  readonly amountBounds?: OfferAmountBounds;
  readonly expiryHours?: number;
}

export interface OfferActionServiceInput {
  readonly offerId: string;
  readonly expectedVersion?: number;
}

export interface CounterOfferServiceInput {
  readonly offerId: string;
  readonly counterOfferId?: string;
  readonly amountInr: number;
  readonly exchangeNote?: string | null;
  readonly amountBounds?: OfferAmountBounds;
  readonly expiryHours?: number;
  readonly expectedVersion?: number;
}

export interface OfferServiceResult {
  readonly offer: OfferSnapshot;
  readonly events: readonly DomainEvent[];
  readonly effects: readonly OfferSideEffect[];
}

export interface AcceptOfferServiceResult extends OfferServiceResult {
  readonly listingReserved: boolean;
  readonly cancelledCompetingOffers: number;
}

export interface CounterOfferServiceResult extends OfferServiceResult {
  readonly counterOffer: OfferSnapshot;
}

/**
 * Transactional repository contract for `OfferService` (`P2-DOM-02`).
 * Implementations must execute row lookups inside a transaction using `FOR UPDATE`
 * locking and enforce single-accepted-offer uniqueness (`uq_offers_one_accepted_per_listing`).
 */
export interface OfferTx {
  findListingForUpdate(listingId: string): Promise<OfferListingContext | null>;
  findConversationById(conversationId: string): Promise<OfferConversationContext | null>;
  findOfferForUpdate(offerId: string): Promise<OfferSnapshot | null>;
  findAcceptedOfferForListing(listingId: string): Promise<OfferSnapshot | null>;
  createOffer(snapshot: OfferSnapshot): Promise<OfferSnapshot>;
  updateOfferWithCas(
    offerId: string,
    expectedVersion: number,
    next: OfferSnapshot,
  ): Promise<OfferSnapshot | null>;
  cancelCompetingPendingOffers(
    listingId: string,
    acceptedOfferId: string,
    now: Date,
  ): Promise<number>;
  reserveListing(listingId: string, offerId: string, now: Date): Promise<void>;
}

export interface OfferRepository {
  runInTransaction<T>(fn: (tx: OfferTx) => Promise<T>): Promise<T>;
}

export interface OfferServiceDeps {
  readonly repo: OfferRepository;
  readonly generateId?: () => string;
}

function defaultId(): string {
  return globalThis.crypto.randomUUID();
}

function assertVersionMatches(current: OfferSnapshot, expectedVersion?: number): void {
  if (expectedVersion !== undefined && current.version !== expectedVersion) {
    throw DomainError.conflict(
      `Offer version conflict: expected ${expectedVersion}, found ${current.version}`,
    );
  }
}

/**
 * Detects Postgres/Prisma unique constraint violations on
 * `uq_offers_one_accepted_per_listing` (including `P2002` and `23505`).
 */
export function isUniqueAcceptedOfferConflict(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const record = err as {
    readonly code?: unknown;
    readonly message?: unknown;
    readonly meta?: { readonly target?: unknown; readonly constraint?: unknown };
  };
  const message = typeof record.message === 'string' ? record.message : '';
  const target = record.meta?.target;
  const constraint = record.meta?.constraint;

  const mentionsConstraint =
    message.includes('uq_offers_one_accepted_per_listing') ||
    (typeof constraint === 'string' && constraint.includes('uq_offers_one_accepted_per_listing')) ||
    (typeof target === 'string' && target.includes('uq_offers_one_accepted_per_listing')) ||
    (Array.isArray(target) &&
      target.some((entry) => String(entry).includes('uq_offers_one_accepted_per_listing')));

  if (mentionsConstraint) {
    return true;
  }

  return (record.code === 'P2002' || record.code === '23505') && message.toLowerCase().includes('offer');
}

function mapUniqueOfferError(err: unknown): never {
  if (isUniqueAcceptedOfferConflict(err)) {
    throw DomainError.conflict('Another offer has already been accepted for this listing', {
      messageKey: 'errors.offer_already_accepted',
      cause: err,
    });
  }
  throw err;
}

/**
 * Transactional Offer Negotiation Service (`P2-DOM-02`, `10 §7`).
 *
 * Wraps the pure `offerMachine` inside a DB transaction port enforcing `FOR UPDATE`
 * locking, single-accepted-offer uniqueness (`uq_offers_one_accepted_per_listing`),
 * strict turn-taking counter-offers, decline/withdraw/expire transitions, and
 * atomic listing reservation coordination.
 */
export class OfferService {
  private readonly repo: OfferRepository;
  private readonly generateId: () => string;

  constructor(deps: OfferServiceDeps) {
    this.repo = deps.repo;
    this.generateId = deps.generateId ?? defaultId;
  }

  public submitOffer(
    input: SubmitOfferServiceInput,
    ctx: MachineContext,
  ): Promise<OfferServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const listing = await tx.findListingForUpdate(input.listingId);
      if (!listing) {
        throw DomainError.notFound(`Listing "${input.listingId}" not found`);
      }

      const conversation = await tx.findConversationById(input.conversationId);
      if (!conversation) {
        throw DomainError.notFound(`Conversation "${input.conversationId}" not found`);
      }

      if (
        conversation.listingId !== listing.id ||
        conversation.buyerId !== input.buyerId ||
        conversation.sellerId !== listing.sellerId
      ) {
        throw DomainError.validation('Conversation does not match listing and buyer participants', [
          {
            field: 'conversationId',
            issue: 'participant_mismatch',
            message: 'Conversation must belong to the target listing and buyer',
          },
        ]);
      }

      const transition = createOffer(
        {
          id: input.id ?? this.generateId(),
          listingId: listing.id,
          conversationId: conversation.id,
          buyerId: input.buyerId,
          sellerId: listing.sellerId,
          listingStatus: listing.status,
          amountInr: input.amountInr,
          ...(input.exchangeNote !== undefined ? { exchangeNote: input.exchangeNote } : {}),
          ...(input.amountBounds !== undefined ? { amountBounds: input.amountBounds } : {}),
          ...(input.expiryHours !== undefined ? { expiryHours: input.expiryHours } : {}),
        },
        ctx,
      );

      const saved = await tx.createOffer(transition.state);
      return {
        offer: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public acceptOffer(
    input: OfferActionServiceInput,
    ctx: MachineContext,
  ): Promise<AcceptOfferServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findOfferForUpdate(input.offerId);
      if (!current) {
        throw DomainError.notFound(`Offer "${input.offerId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const listing = await tx.findListingForUpdate(current.listingId);
      if (!listing) {
        throw DomainError.notFound(`Listing "${current.listingId}" not found`);
      }

      const existingAccepted = await tx.findAcceptedOfferForListing(current.listingId);
      if (existingAccepted && existingAccepted.id !== current.id) {
        throw DomainError.conflict('Another offer has already been accepted for this listing', {
          messageKey: 'errors.offer_already_accepted',
        });
      }

      const transition = transitionOffer(current, { type: 'ACCEPT' }, ctx);

      let saved: OfferSnapshot | null;
      try {
        saved = await tx.updateOfferWithCas(current.id, current.version, transition.state);
      } catch (err) {
        mapUniqueOfferError(err);
      }

      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating offer ${current.id} at version ${current.version}`,
        );
      }

      let listingReserved = false;
      let cancelledCompetingOffers = 0;
      for (const effect of transition.effects) {
        if (effect.kind === 'CANCEL_COMPETING_OFFERS') {
          cancelledCompetingOffers = await tx.cancelCompetingPendingOffers(
            effect.listingId,
            effect.acceptedOfferId,
            ctx.now,
          );
        } else if (effect.kind === 'RESERVE_LISTING') {
          await tx.reserveListing(effect.listingId, effect.offerId, ctx.now);
          listingReserved = true;
        }
      }

      return {
        offer: saved,
        listingReserved,
        cancelledCompetingOffers,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public counterOffer(
    input: CounterOfferServiceInput,
    ctx: MachineContext,
  ): Promise<CounterOfferServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findOfferForUpdate(input.offerId);
      if (!current) {
        throw DomainError.notFound(`Offer "${input.offerId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const counterOfferId = input.counterOfferId ?? this.generateId();
      const transition = transitionOffer(
        current,
        {
          type: 'COUNTER',
          counterOfferId,
          amountInr: input.amountInr,
          ...(input.exchangeNote !== undefined ? { exchangeNote: input.exchangeNote } : {}),
          ...(input.amountBounds !== undefined ? { amountBounds: input.amountBounds } : {}),
          ...(input.expiryHours !== undefined ? { expiryHours: input.expiryHours } : {}),
        },
        ctx,
      );

      const savedParent = await tx.updateOfferWithCas(current.id, current.version, transition.state);
      if (savedParent === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating offer ${current.id} at version ${current.version}`,
        );
      }

      const counterEffect = transition.effects.find((e) => e.kind === 'CREATE_COUNTER_OFFER');
      if (!counterEffect || counterEffect.kind !== 'CREATE_COUNTER_OFFER') {
        throw DomainError.internal('Offer machine did not emit CREATE_COUNTER_OFFER effect');
      }

      const savedCounter = await tx.createOffer({
        id: counterEffect.counterOfferId,
        listingId: counterEffect.listingId,
        conversationId: counterEffect.conversationId,
        buyerId: counterEffect.buyerId,
        sellerId: counterEffect.sellerId,
        proposerId: counterEffect.proposerId,
        parentOfferId: counterEffect.parentOfferId,
        amountInr: counterEffect.amountInr,
        exchangeNote: counterEffect.exchangeNote,
        status: 'PENDING',
        round: counterEffect.round,
        expiresAt: new Date(counterEffect.expiresAt),
        respondedAt: null,
        version: 1,
      });

      return {
        offer: savedParent,
        counterOffer: savedCounter,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public declineOffer(
    input: OfferActionServiceInput,
    ctx: MachineContext,
  ): Promise<OfferServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findOfferForUpdate(input.offerId);
      if (!current) {
        throw DomainError.notFound(`Offer "${input.offerId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionOffer(current, { type: 'DECLINE' }, ctx);
      const saved = await tx.updateOfferWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating offer ${current.id} at version ${current.version}`,
        );
      }

      return {
        offer: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public withdrawOffer(
    input: OfferActionServiceInput,
    ctx: MachineContext,
  ): Promise<OfferServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findOfferForUpdate(input.offerId);
      if (!current) {
        throw DomainError.notFound(`Offer "${input.offerId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionOffer(current, { type: 'WITHDRAW' }, ctx);
      const saved = await tx.updateOfferWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating offer ${current.id} at version ${current.version}`,
        );
      }

      return {
        offer: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public expireOffer(
    input: OfferActionServiceInput,
    ctx: MachineContext,
  ): Promise<OfferServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findOfferForUpdate(input.offerId);
      if (!current) {
        throw DomainError.notFound(`Offer "${input.offerId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionOffer(current, { type: 'EXPIRE' }, ctx);
      const saved = await tx.updateOfferWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating offer ${current.id} at version ${current.version}`,
        );
      }

      return {
        offer: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }
}
