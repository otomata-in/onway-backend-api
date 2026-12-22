import type { ListingStatus } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';
import {
  assertReservationsComplianceApproved,
  createReservation,
  isReservationHoldExpired,
  transitionReservation,
  type ReservationSideEffect,
  type ReservationSnapshot,
} from '../machines/reservationMachine.js';
import type { MachineContext } from '../machines/types.js';

export interface ReservationListingContext {
  readonly id: string;
  readonly sellerId: string;
  readonly status: ListingStatus;
  readonly priceInr: number | null;
}

export interface ReservationPaymentEventRecord {
  readonly providerEventId: string;
  readonly reservationId: string;
  readonly processedAt: Date;
}

export interface CreateReservationServiceInput {
  readonly id?: string;
  readonly listingId: string;
  readonly conversationId?: string | null;
  readonly buyerId: string;
  readonly amountInr: number;
  readonly holdWindowHours?: number;
  readonly complianceApproved?: boolean;
}

export interface CaptureReservationPaymentServiceInput {
  readonly reservationId: string;
  readonly providerEventId: string;
  readonly providerPaymentId?: string | null;
  readonly holdWindowHours?: number;
  readonly expectedVersion?: number;
  readonly complianceApproved?: boolean;
}

export interface ReservationActionServiceInput {
  readonly reservationId: string;
  readonly expectedVersion?: number;
}

export interface ApproveReservationReleaseServiceInput extends ReservationActionServiceInput {
  readonly markListingSold?: boolean;
}

export interface ReleaseReservationServiceInput extends ReservationActionServiceInput {
  readonly requireBuyerApproval?: boolean;
  readonly markListingSold?: boolean;
}

export interface RefundReservationServiceInput extends ReservationActionServiceInput {
  readonly reason?: string;
}

export interface CancelReservationServiceInput extends ReservationActionServiceInput {
  readonly reason?: string;
}

export interface SweepExpiredReservationsInput {
  readonly limit?: number;
}

export interface ReservationServiceResult {
  readonly reservation: ReservationSnapshot;
  readonly events: readonly DomainEvent[];
  readonly effects: readonly ReservationSideEffect[];
}

export interface CaptureReservationPaymentResult extends ReservationServiceResult {
  readonly deduplicated: boolean;
}

export interface SweepExpiredReservationsResult {
  readonly sweptCount: number;
  readonly refundedCount: number;
  readonly results: readonly ReservationServiceResult[];
}

/**
 * Unit-of-work transactional repository port for `ReservationService` (`P4-DOM-01`).
 * Implementations must serialize concurrent reservations per listing (`FOR UPDATE`),
 * deduplicate `providerEventId` webhook deliveries, and enforce CAS on `version`.
 */
export interface ReservationTx {
  findListingForUpdate(listingId: string): Promise<ReservationListingContext | null>;
  findActiveReservationForListing(listingId: string): Promise<ReservationSnapshot | null>;
  findReservationForUpdate(reservationId: string): Promise<ReservationSnapshot | null>;
  findExpiredReservations(now: Date, limit: number): Promise<readonly ReservationSnapshot[]>;
  findProcessedPaymentEvent(
    providerEventId: string,
  ): Promise<ReservationPaymentEventRecord | null>;
  recordPaymentEvent(record: ReservationPaymentEventRecord): Promise<void>;
  createReservation(snapshot: ReservationSnapshot): Promise<ReservationSnapshot>;
  updateReservationWithCas(
    reservationId: string,
    expectedVersion: number,
    next: ReservationSnapshot,
  ): Promise<ReservationSnapshot | null>;
  lockListingAsReserved(
    listingId: string,
    reservationId: string,
    holdExpiresAt: Date,
  ): Promise<void>;
  unlockListingReservation(
    listingId: string,
    reservationId: string,
    markListingSold: boolean,
  ): Promise<void>;
}

export interface ReservationRepository {
  runInTransaction<T>(fn: (tx: ReservationTx) => Promise<T>): Promise<T>;
}

export interface ReservationServiceDeps {
  readonly repo: ReservationRepository;
  /**
   * Fail-closed RBI/legal compliance gate (`00 D-17`).
   * Defaults to `false` when omitted so reservations remain blocked until explicitly enabled.
   */
  readonly complianceApproved?: boolean | (() => boolean);
  readonly generateId?: () => string;
}

function defaultId(): string {
  return globalThis.crypto.randomUUID();
}

function assertVersionMatches(current: ReservationSnapshot, expectedVersion?: number): void {
  if (expectedVersion !== undefined && current.version !== expectedVersion) {
    throw DomainError.conflict(
      `Reservation version conflict: expected ${expectedVersion}, found ${current.version}`,
    );
  }
}

async function applyListingReservationEffects(
  tx: ReservationTx,
  effects: readonly ReservationSideEffect[],
): Promise<void> {
  for (const effect of effects) {
    if (effect.kind === 'LOCK_LISTING_RESERVATION') {
      await tx.lockListingAsReserved(
        effect.listingId,
        effect.reservationId,
        new Date(effect.holdExpiresAt),
      );
    } else if (effect.kind === 'UNLOCK_LISTING_RESERVATION') {
      await tx.unlockListingReservation(
        effect.listingId,
        effect.reservationId,
        effect.markListingSold,
      );
    }
  }
}

/**
 * Transactional Protected Reservation / Token Hold Service (`P4-DOM-01`).
 *
 * Wraps `reservationMachine` with:
 * - Fail-closed `complianceApproved === true` check (`RESERVATIONS_COMPLIANCE_NOT_APPROVED`)
 * - Single active reservation hold per listing (`PENDING_CAPTURE` | `HELD`)
 * - Idempotent payment capture deduplication by `providerEventId`
 * - Mutual / seller release to seller, buyer refund, seller cancellation auto-refund, and 72h expiry sweep.
 */
export class ReservationService {
  private readonly repo: ReservationRepository;
  private readonly complianceGate: boolean | (() => boolean);
  private readonly generateId: () => string;

  constructor(deps: ReservationServiceDeps) {
    this.repo = deps.repo;
    this.complianceGate = deps.complianceApproved ?? false;
    this.generateId = deps.generateId ?? defaultId;
  }

  private resolveCompliance(callFlag?: boolean): boolean {
    const serviceApproved =
      typeof this.complianceGate === 'function'
        ? this.complianceGate() === true
        : this.complianceGate === true;

    if (!serviceApproved) {
      return false;
    }
    return callFlag === undefined ? true : callFlag === true;
  }

  public createReservation(
    input: CreateReservationServiceInput,
    ctx: MachineContext,
  ): Promise<ReservationServiceResult> {
    const effectiveCompliance = this.resolveCompliance(input.complianceApproved);
    try {
      assertReservationsComplianceApproved(effectiveCompliance);
    } catch (err) {
      return Promise.reject(err);
    }

    return this.repo.runInTransaction(async (tx) => {
      const listing = await tx.findListingForUpdate(input.listingId);
      if (!listing) {
        throw DomainError.notFound(`Listing "${input.listingId}" not found`);
      }

      if (listing.priceInr === null || listing.priceInr <= 0) {
        throw DomainError.validation(
          'Listing must have a positive INR price for protected token reservation',
          [
            {
              field: 'listingPriceInr',
              issue: 'missing_listing_price',
              message: 'Free or unpriced listings cannot accept token reservations',
            },
          ],
        );
      }

      const activeExisting = await tx.findActiveReservationForListing(listing.id);
      const transition = createReservation(
        {
          id: input.id ?? this.generateId(),
          listingId: listing.id,
          ...(input.conversationId !== undefined ? { conversationId: input.conversationId } : {}),
          buyerId: input.buyerId,
          sellerId: listing.sellerId,
          listingStatus: listing.status,
          listingPriceInr: listing.priceInr,
          amountInr: input.amountInr,
          complianceApproved: effectiveCompliance,
          hasActiveReservationOnListing: activeExisting !== null,
          ...(input.holdWindowHours !== undefined
            ? { holdWindowHours: input.holdWindowHours }
            : {}),
        },
        ctx,
      );

      const saved = await tx.createReservation(transition.state);
      return {
        reservation: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  /**
   * Idempotently captures a reservation token hold from a payment webhook event.
   */
  public capturePayment(
    input: CaptureReservationPaymentServiceInput,
    ctx: MachineContext,
  ): Promise<CaptureReservationPaymentResult> {
    const effectiveCompliance = this.resolveCompliance(input.complianceApproved);
    try {
      assertReservationsComplianceApproved(effectiveCompliance);
    } catch (err) {
      return Promise.reject(err);
    }

    const providerEventId = input.providerEventId.trim();
    if (providerEventId.length === 0) {
      return Promise.reject(
        DomainError.validation('providerEventId is required for reservation payment capture', [
          {
            field: 'providerEventId',
            issue: 'required',
            message: 'providerEventId must be a non-empty string',
          },
        ]),
      );
    }

    return this.repo.runInTransaction(async (tx) => {
      const alreadyProcessed = await tx.findProcessedPaymentEvent(providerEventId);
      if (alreadyProcessed) {
        const existing = await tx.findReservationForUpdate(alreadyProcessed.reservationId);
        if (!existing) {
          throw DomainError.notFound(
            `Reservation "${alreadyProcessed.reservationId}" not found`,
          );
        }
        return {
          reservation: existing,
          deduplicated: true,
          events: [],
          effects: [],
        };
      }

      const current = await tx.findReservationForUpdate(input.reservationId);
      if (!current) {
        throw DomainError.notFound(`Reservation "${input.reservationId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      if (current.status === 'HELD' && current.captureEventId === providerEventId) {
        await tx.recordPaymentEvent({
          providerEventId,
          reservationId: current.id,
          processedAt: ctx.now,
        });
        return {
          reservation: current,
          deduplicated: true,
          events: [],
          effects: [],
        };
      }

      const competingActive = await tx.findActiveReservationForListing(current.listingId);
      if (competingActive && competingActive.id !== current.id) {
        throw DomainError.conflict(
          `Listing "${current.listingId}" already has another active reservation hold`,
        );
      }

      const transition = transitionReservation(
        current,
        {
          type: 'CAPTURE_PAYMENT',
          providerEventId,
          ...(input.providerPaymentId !== undefined
            ? { providerPaymentId: input.providerPaymentId }
            : {}),
          complianceApproved: effectiveCompliance,
          ...(input.holdWindowHours !== undefined
            ? { holdWindowHours: input.holdWindowHours }
            : {}),
        },
        ctx,
      );

      const saved = await tx.updateReservationWithCas(
        current.id,
        current.version,
        transition.state,
      );
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict capturing reservation ${current.id} at version ${current.version}`,
        );
      }

      await tx.recordPaymentEvent({
        providerEventId,
        reservationId: saved.id,
        processedAt: ctx.now,
      });

      await applyListingReservationEffects(tx, transition.effects);

      return {
        reservation: saved,
        deduplicated: false,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  private async executeTransition(
    reservationId: string,
    expectedVersion: number | undefined,
    command: Parameters<typeof transitionReservation>[1],
    ctx: MachineContext,
  ): Promise<ReservationServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findReservationForUpdate(reservationId);
      if (!current) {
        throw DomainError.notFound(`Reservation "${reservationId}" not found`);
      }
      assertVersionMatches(current, expectedVersion);

      const transition = transitionReservation(current, command, ctx);
      const saved = await tx.updateReservationWithCas(
        current.id,
        current.version,
        transition.state,
      );
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating reservation ${current.id} at version ${current.version}`,
        );
      }

      await applyListingReservationEffects(tx, transition.effects);

      return {
        reservation: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public approveRelease(
    input: ApproveReservationReleaseServiceInput,
    ctx: MachineContext,
  ): Promise<ReservationServiceResult> {
    return this.executeTransition(
      input.reservationId,
      input.expectedVersion,
      {
        type: 'APPROVE_RELEASE',
        ...(input.markListingSold !== undefined
          ? { markListingSold: input.markListingSold }
          : {}),
      },
      ctx,
    );
  }

  public releaseToSeller(
    input: ReleaseReservationServiceInput,
    ctx: MachineContext,
  ): Promise<ReservationServiceResult> {
    return this.executeTransition(
      input.reservationId,
      input.expectedVersion,
      {
        type: 'RELEASE_TO_SELLER',
        ...(input.requireBuyerApproval !== undefined
          ? { requireBuyerApproval: input.requireBuyerApproval }
          : {}),
        ...(input.markListingSold !== undefined
          ? { markListingSold: input.markListingSold }
          : {}),
      },
      ctx,
    );
  }

  public refundToBuyer(
    input: RefundReservationServiceInput,
    ctx: MachineContext,
  ): Promise<ReservationServiceResult> {
    return this.executeTransition(
      input.reservationId,
      input.expectedVersion,
      {
        type: 'REFUND_TO_BUYER',
        ...(input.reason !== undefined ? { reason: input.reason } : {}),
      },
      ctx,
    );
  }

  public cancelReservation(
    input: CancelReservationServiceInput,
    ctx: MachineContext,
  ): Promise<ReservationServiceResult> {
    return this.executeTransition(
      input.reservationId,
      input.expectedVersion,
      {
        type: 'CANCEL',
        ...(input.reason !== undefined ? { reason: input.reason } : {}),
      },
      ctx,
    );
  }

  /**
   * Sweeps expired `PENDING_CAPTURE` and `HELD` reservations as of `ctx.now`,
   * issuing automatic buyer refunds and unlocking listings for expired `HELD` records.
   */
  public sweepExpiredHolds(
    input: SweepExpiredReservationsInput = {},
    ctx: MachineContext,
  ): Promise<SweepExpiredReservationsResult> {
    const limit = input.limit ?? 100;
    if (!Number.isInteger(limit) || limit <= 0) {
      return Promise.reject(
        DomainError.validation('Sweep limit must be a positive integer', [
          {
            field: 'limit',
            issue: 'invalid_limit',
            message: 'limit must be >= 1',
          },
        ]),
      );
    }

    return this.repo.runInTransaction(async (tx) => {
      const candidates = await tx.findExpiredReservations(ctx.now, limit);
      const results: ReservationServiceResult[] = [];
      let refundedCount = 0;

      for (const candidate of candidates) {
        const locked = await tx.findReservationForUpdate(candidate.id);
        if (!locked || !isReservationHoldExpired(locked, ctx.now)) {
          continue;
        }

        const transition = transitionReservation(locked, { type: 'EXPIRE' }, ctx);
        const saved = await tx.updateReservationWithCas(
          locked.id,
          locked.version,
          transition.state,
        );
        if (saved === null) {
          continue;
        }

        await applyListingReservationEffects(tx, transition.effects);
        if (saved.refundIssued) {
          refundedCount += 1;
        }

        results.push({
          reservation: saved,
          events: transition.events,
          effects: transition.effects,
        });
      }

      return {
        sweptCount: results.length,
        refundedCount,
        results,
      };
    });
  }
}
