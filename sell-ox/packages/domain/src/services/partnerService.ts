import type { ListingStatus, ModeKey } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';
import {
  calculatePartnerQuote,
  checkPartnerSla,
  createPartnerQuote,
  INSPECTED_BADGE_LABEL,
  transitionPartnerOrder,
  type CalculatePartnerQuoteInput,
  type InspectionPartnerType,
  type PartnerInspectionOutcome,
  type PartnerOrderSideEffect,
  type PartnerOrderSnapshot,
  type PartnerOrderStatus,
  type PartnerQuoteBreakdown,
  type PartnerType,
} from '../machines/partnerOrderMachine.js';
import type { MachineContext } from '../machines/types.js';

export interface PartnerListingContext {
  readonly id: string;
  readonly sellerId: string;
  readonly status: ListingStatus;
  readonly modeKey?: ModeKey;
  readonly categoryKey?: string;
}

export interface PartnerWebhookEventRecord {
  readonly webhookEventId: string;
  readonly orderId: string;
  readonly status: PartnerOrderStatus;
  readonly processedAt: Date;
}

export interface ListingInspectionBadgeRecord {
  readonly listingId: string;
  readonly orderId: string;
  readonly partnerType: InspectionPartnerType;
  readonly badgeLabel: typeof INSPECTED_BADGE_LABEL;
  readonly reportUrl: string | null;
  readonly issuedAt: Date;
}

export interface CreatePartnerQuoteServiceInput {
  readonly id?: string;
  readonly listingId: string;
  readonly conversationId?: string | null;
  readonly requesterId: string;
  readonly partnerType: PartnerType;
  readonly partnerProviderKey: string;
  readonly distanceKm?: number;
  readonly floorsWithoutLift?: number;
  readonly fragileHandling?: boolean;
  readonly quotedPriceInr?: number;
  readonly quoteTtlMinutes?: number;
}

export interface BookPartnerOrderServiceInput {
  readonly orderId: string;
  readonly scheduledAt?: Date | null;
  readonly slaHours?: number;
  readonly slaDueAt?: Date;
  readonly externalOrderId?: string | null;
  readonly expectedVersion?: number;
}

export type PartnerWebhookTargetStatus = 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface SyncPartnerWebhookServiceInput {
  readonly orderId: string;
  readonly webhookEventId: string;
  readonly status: PartnerWebhookTargetStatus;
  readonly externalOrderId?: string | null;
  readonly passed?: boolean;
  readonly inspection?: PartnerInspectionOutcome | null;
  readonly cancellationReason?: string;
  readonly expectedVersion?: number;
}

export interface CancelPartnerOrderServiceInput {
  readonly orderId: string;
  readonly reason?: string;
  readonly expectedVersion?: number;
}

export interface DetectPartnerSlaBreachesInput {
  readonly limit?: number;
}

export interface PartnerServiceResult {
  readonly order: PartnerOrderSnapshot;
  readonly events: readonly DomainEvent[];
  readonly effects: readonly PartnerOrderSideEffect[];
}

export interface SyncPartnerWebhookResult extends PartnerServiceResult {
  readonly deduplicated: boolean;
}

export interface DetectPartnerSlaBreachesResult {
  readonly breachedCount: number;
  readonly results: readonly PartnerServiceResult[];
}

/**
 * Unit-of-work transactional repository port for `PartnerService` (`P4-DOM-01`).
 */
export interface PartnerTx {
  findListingById(listingId: string): Promise<PartnerListingContext | null>;
  findOrderForUpdate(orderId: string): Promise<PartnerOrderSnapshot | null>;
  findOverdueOrders(now: Date, limit: number): Promise<readonly PartnerOrderSnapshot[]>;
  findProcessedWebhookEvent(
    webhookEventId: string,
  ): Promise<PartnerWebhookEventRecord | null>;
  recordWebhookEvent(record: PartnerWebhookEventRecord): Promise<void>;
  createOrder(snapshot: PartnerOrderSnapshot): Promise<PartnerOrderSnapshot>;
  updateOrderWithCas(
    orderId: string,
    expectedVersion: number,
    next: PartnerOrderSnapshot,
  ): Promise<PartnerOrderSnapshot | null>;
  issueListingInspectionBadge(record: ListingInspectionBadgeRecord): Promise<void>;
}

export interface PartnerRepository {
  runInTransaction<T>(fn: (tx: PartnerTx) => Promise<T>): Promise<T>;
}

export interface PartnerServiceDeps {
  readonly repo: PartnerRepository;
  readonly generateId?: () => string;
}

function defaultId(): string {
  return globalThis.crypto.randomUUID();
}

function assertVersionMatches(current: PartnerOrderSnapshot, expectedVersion?: number): void {
  if (expectedVersion !== undefined && current.version !== expectedVersion) {
    throw DomainError.conflict(
      `PartnerOrder version conflict: expected ${expectedVersion}, found ${current.version}`,
    );
  }
}

function assertPartnerTypeCompatibleWithListing(
  partnerType: PartnerType,
  listing: PartnerListingContext,
): void {
  const mode = listing.modeKey;
  if (!mode) {
    return;
  }

  if (partnerType === 'VEHICLE_INSPECTION' && mode !== 'motors') {
    throw DomainError.validation(
      `VEHICLE_INSPECTION is only available for motors listings (got mode "${mode}")`,
      [
        {
          field: 'partnerType',
          issue: 'incompatible_listing_mode',
          message: 'Vehicle inspection requires a motors listing',
        },
      ],
    );
  }

  if (partnerType === 'PROPERTY_LEGAL_CHECK' && mode !== 'real_estate') {
    throw DomainError.validation(
      `PROPERTY_LEGAL_CHECK is only available for real_estate listings (got mode "${mode}")`,
      [
        {
          field: 'partnerType',
          issue: 'incompatible_listing_mode',
          message: 'Property legal check requires a real_estate listing',
        },
      ],
    );
  }
}

async function applyPartnerOrderEffects(
  tx: PartnerTx,
  effects: readonly PartnerOrderSideEffect[],
): Promise<void> {
  for (const effect of effects) {
    if (effect.kind === 'ISSUE_LISTING_INSPECTION_BADGE') {
      await tx.issueListingInspectionBadge({
        listingId: effect.listingId,
        orderId: effect.orderId,
        partnerType: effect.partnerType,
        badgeLabel: effect.badgeLabel,
        reportUrl: effect.reportUrl,
        issuedAt: new Date(effect.issuedAt),
      });
    }
  }
}

/**
 * Transactional Logistics & Inspection Partner Service (`P4-DOM-01`).
 *
 * Wraps `partnerOrderMachine` providing deterministic quote calculation, booking creation,
 * idempotent webhook status synchronization, SLA breach detection, and `"Inspected"`
 * listing badge issuance upon passing vehicle or property legal inspection.
 */
export class PartnerService {
  private readonly repo: PartnerRepository;
  private readonly generateId: () => string;

  constructor(deps: PartnerServiceDeps) {
    this.repo = deps.repo;
    this.generateId = deps.generateId ?? defaultId;
  }

  public getQuoteBreakdown(input: CalculatePartnerQuoteInput): PartnerQuoteBreakdown {
    return calculatePartnerQuote(input);
  }

  public createQuote(
    input: CreatePartnerQuoteServiceInput,
    ctx: MachineContext,
  ): Promise<PartnerServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const listing = await tx.findListingById(input.listingId);
      if (!listing) {
        throw DomainError.notFound(`Listing "${input.listingId}" not found`);
      }

      assertPartnerTypeCompatibleWithListing(input.partnerType, listing);

      const calculated = calculatePartnerQuote({
        partnerType: input.partnerType,
        ...(input.distanceKm !== undefined ? { distanceKm: input.distanceKm } : {}),
        ...(input.floorsWithoutLift !== undefined
          ? { floorsWithoutLift: input.floorsWithoutLift }
          : {}),
        ...(input.fragileHandling !== undefined
          ? { fragileHandling: input.fragileHandling }
          : {}),
        ...(input.quotedPriceInr !== undefined
          ? { baseFeeOverrideInr: input.quotedPriceInr }
          : {}),
      });

      const quotedPriceInr = input.quotedPriceInr ?? calculated.totalPriceInr;

      const transition = createPartnerQuote(
        {
          id: input.id ?? this.generateId(),
          listingId: listing.id,
          ...(input.conversationId !== undefined ? { conversationId: input.conversationId } : {}),
          requesterId: input.requesterId,
          sellerId: listing.sellerId,
          listingStatus: listing.status,
          partnerType: input.partnerType,
          partnerProviderKey: input.partnerProviderKey,
          quotedPriceInr,
          ...(input.quoteTtlMinutes !== undefined
            ? { quoteTtlMinutes: input.quoteTtlMinutes }
            : {}),
        },
        ctx,
      );

      const saved = await tx.createOrder(transition.state);
      return {
        order: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  private executeTransition(
    orderId: string,
    expectedVersion: number | undefined,
    command: Parameters<typeof transitionPartnerOrder>[1],
    ctx: MachineContext,
  ): Promise<PartnerServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findOrderForUpdate(orderId);
      if (!current) {
        throw DomainError.notFound(`PartnerOrder "${orderId}" not found`);
      }
      assertVersionMatches(current, expectedVersion);

      const transition = transitionPartnerOrder(current, command, ctx);
      const saved = await tx.updateOrderWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating partner order ${current.id} at version ${current.version}`,
        );
      }

      await applyPartnerOrderEffects(tx, transition.effects);

      return {
        order: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public bookOrder(
    input: BookPartnerOrderServiceInput,
    ctx: MachineContext,
  ): Promise<PartnerServiceResult> {
    return this.executeTransition(
      input.orderId,
      input.expectedVersion,
      {
        type: 'BOOK',
        ...(input.scheduledAt !== undefined ? { scheduledAt: input.scheduledAt } : {}),
        ...(input.slaHours !== undefined ? { slaHours: input.slaHours } : {}),
        ...(input.slaDueAt !== undefined ? { slaDueAt: input.slaDueAt } : {}),
        ...(input.externalOrderId !== undefined
          ? { externalOrderId: input.externalOrderId }
          : {}),
      },
      ctx,
    );
  }

  /**
   * Idempotently applies a partner webhook status update (`IN_PROGRESS`, `COMPLETED`, `CANCELLED`),
   * issuing the `"Inspected"` badge when `VEHICLE_INSPECTION` or `PROPERTY_LEGAL_CHECK` completes with `passed: true`.
   */
  public syncWebhookStatus(
    input: SyncPartnerWebhookServiceInput,
    ctx: MachineContext,
  ): Promise<SyncPartnerWebhookResult> {
    const webhookEventId = input.webhookEventId.trim();
    if (webhookEventId.length === 0) {
      return Promise.reject(
        DomainError.validation('webhookEventId is required for partner webhook sync', [
          {
            field: 'webhookEventId',
            issue: 'required',
            message: 'webhookEventId must be a non-empty string',
          },
        ]),
      );
    }

    return this.repo.runInTransaction(async (tx) => {
      const alreadyProcessed = await tx.findProcessedWebhookEvent(webhookEventId);
      if (alreadyProcessed) {
        const existing = await tx.findOrderForUpdate(alreadyProcessed.orderId);
        if (!existing) {
          throw DomainError.notFound(`PartnerOrder "${alreadyProcessed.orderId}" not found`);
        }
        return {
          order: existing,
          deduplicated: true,
          events: [],
          effects: [],
        };
      }

      const current = await tx.findOrderForUpdate(input.orderId);
      if (!current) {
        throw DomainError.notFound(`PartnerOrder "${input.orderId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      if (current.processedWebhookEventIds.includes(webhookEventId)) {
        await tx.recordWebhookEvent({
          webhookEventId,
          orderId: current.id,
          status: current.status,
          processedAt: ctx.now,
        });
        return {
          order: current,
          deduplicated: true,
          events: [],
          effects: [],
        };
      }

      const transition =
        input.status === 'IN_PROGRESS'
          ? transitionPartnerOrder(
              current,
              {
                type: 'START_PROGRESS',
                webhookEventId,
                ...(input.externalOrderId !== undefined
                  ? { externalOrderId: input.externalOrderId }
                  : {}),
              },
              ctx,
            )
          : input.status === 'COMPLETED'
            ? transitionPartnerOrder(
                current,
                {
                  type: 'COMPLETE',
                  webhookEventId,
                  ...(input.externalOrderId !== undefined
                    ? { externalOrderId: input.externalOrderId }
                    : {}),
                  ...(input.passed !== undefined ? { passed: input.passed } : {}),
                  ...(input.inspection !== undefined ? { inspection: input.inspection } : {}),
                },
                ctx,
              )
            : transitionPartnerOrder(
                current,
                {
                  type: 'CANCEL',
                  webhookEventId,
                  ...(input.cancellationReason !== undefined
                    ? { reason: input.cancellationReason }
                    : {}),
                },
                ctx,
              );

      const wasNoOp = transition.state.version === current.version;
      let saved = transition.state;

      if (!wasNoOp) {
        const updated = await tx.updateOrderWithCas(
          current.id,
          current.version,
          transition.state,
        );
        if (updated === null) {
          throw DomainError.conflict(
            `Optimistic lock conflict updating partner order ${current.id} at version ${current.version}`,
          );
        }
        saved = updated;
      }

      await tx.recordWebhookEvent({
        webhookEventId,
        orderId: saved.id,
        status: saved.status,
        processedAt: ctx.now,
      });

      await applyPartnerOrderEffects(tx, transition.effects);

      return {
        order: saved,
        deduplicated: wasNoOp,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public cancelOrder(
    input: CancelPartnerOrderServiceInput,
    ctx: MachineContext,
  ): Promise<PartnerServiceResult> {
    return this.executeTransition(
      input.orderId,
      input.expectedVersion,
      {
        type: 'CANCEL',
        ...(input.reason !== undefined ? { reason: input.reason } : {}),
      },
      ctx,
    );
  }

  /**
   * Checks overdue `BOOKED` and `IN_PROGRESS` partner bookings against `slaDueAt` and transitions
   * breached bookings to `SLA_BREACHED`.
   */
  public detectSlaBreaches(
    input: DetectPartnerSlaBreachesInput = {},
    ctx: MachineContext,
  ): Promise<DetectPartnerSlaBreachesResult> {
    const limit = input.limit ?? 100;
    if (!Number.isInteger(limit) || limit <= 0) {
      return Promise.reject(
        DomainError.validation('SLA detection limit must be a positive integer', [
          {
            field: 'limit',
            issue: 'invalid_limit',
            message: 'limit must be >= 1',
          },
        ]),
      );
    }

    return this.repo.runInTransaction(async (tx) => {
      const candidates = await tx.findOverdueOrders(ctx.now, limit);
      const results: PartnerServiceResult[] = [];

      for (const candidate of candidates) {
        const locked = await tx.findOrderForUpdate(candidate.id);
        if (!locked) {
          continue;
        }

        const slaEval = checkPartnerSla(locked, ctx);
        if (!slaEval.applicable || !slaEval.breached || locked.status === 'SLA_BREACHED') {
          continue;
        }

        const transition = transitionPartnerOrder(locked, { type: 'CHECK_SLA' }, ctx);
        const saved = await tx.updateOrderWithCas(locked.id, locked.version, transition.state);
        if (saved === null) {
          continue;
        }

        results.push({
          order: saved,
          events: transition.events,
          effects: transition.effects,
        });
      }

      return {
        breachedCount: results.length,
        results,
      };
    });
  }
}
