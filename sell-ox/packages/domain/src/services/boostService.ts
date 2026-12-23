import { ACTIVE_LISTING_LIMITS, RATE_LIMITS, SAVED_SEARCH_LIMITS } from '@sellox/config';
import type { BoostPlan, ListingStatus } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';
import { capPromotedPerPage, MAX_PROMOTED_PER_PAGE } from '../guards/riskScoring.js';
import {
  BOOST_PLAN_DURATIONS_DAYS,
  createBoostOrder,
  transitionBoost,
  type BoostSideEffect,
  type BoostSnapshot,
} from '../machines/boostMachine.js';
import type { MachineContext } from '../machines/types.js';

const MS_PER_DAY = 86_400_000;

export interface BoostPlanMetadata {
  readonly plan: BoostPlan;
  readonly durationDays: number;
  readonly label: string;
  readonly isTopPlacement: boolean;
}

export const BOOST_PLAN_METADATA: Readonly<Record<BoostPlan, BoostPlanMetadata>> = Object.freeze({
  BOOST_3D: Object.freeze({
    plan: 'BOOST_3D',
    durationDays: BOOST_PLAN_DURATIONS_DAYS.BOOST_3D,
    label: '3-Day Boost',
    isTopPlacement: false,
  }),
  BOOST_7D: Object.freeze({
    plan: 'BOOST_7D',
    durationDays: BOOST_PLAN_DURATIONS_DAYS.BOOST_7D,
    label: '7-Day Boost',
    isTopPlacement: false,
  }),
  TOP_7D: Object.freeze({
    plan: 'TOP_7D',
    durationDays: BOOST_PLAN_DURATIONS_DAYS.TOP_7D,
    label: '7-Day Top Placement',
    isTopPlacement: true,
  }),
  REFERRAL_5D: Object.freeze({
    plan: 'REFERRAL_5D',
    durationDays: BOOST_PLAN_DURATIONS_DAYS.REFERRAL_5D,
    label: '5-Day Referral Boost',
    isTopPlacement: false,
  }),
});

export type ProTierSku = 'PRO_MONTHLY' | 'PRO_ANNUAL';

export interface ProTierUpgradeMetadata {
  readonly sku: ProTierSku;
  readonly label: string;
  readonly durationDays: number;
  readonly activeListingLimit: number;
  readonly savedSearchLimit: number;
  readonly mcpRequestsPerDay: number;
  readonly mcpExportPerCall: number;
  readonly mcpExportPerDay: number;
  readonly includesVerifiedSellerBadge: boolean;
}

export const PRO_TIER_UPGRADE_METADATA: Readonly<Record<ProTierSku, ProTierUpgradeMetadata>> =
  Object.freeze({
    PRO_MONTHLY: Object.freeze({
      sku: 'PRO_MONTHLY',
      label: 'Sell-Ox Pro (Monthly)',
      durationDays: 30,
      activeListingLimit: ACTIVE_LISTING_LIMITS.PRO,
      savedSearchLimit: SAVED_SEARCH_LIMITS.PRO,
      mcpRequestsPerDay: RATE_LIMITS.MCP_PRO_RPD,
      mcpExportPerCall: RATE_LIMITS.MCP_PRO_EXPORT_CALL,
      mcpExportPerDay: RATE_LIMITS.MCP_PRO_EXPORT_DAY,
      includesVerifiedSellerBadge: true,
    }),
    PRO_ANNUAL: Object.freeze({
      sku: 'PRO_ANNUAL',
      label: 'Sell-Ox Pro (Annual)',
      durationDays: 365,
      activeListingLimit: ACTIVE_LISTING_LIMITS.PRO,
      savedSearchLimit: SAVED_SEARCH_LIMITS.PRO,
      mcpRequestsPerDay: RATE_LIMITS.MCP_PRO_RPD,
      mcpExportPerCall: RATE_LIMITS.MCP_PRO_EXPORT_CALL,
      mcpExportPerDay: RATE_LIMITS.MCP_PRO_EXPORT_DAY,
      includesVerifiedSellerBadge: true,
    }),
  });

export interface BoostListingContext {
  readonly id: string;
  readonly sellerId: string;
  readonly status: ListingStatus;
}

export interface BoostPaymentEventRecord {
  readonly providerEventId: string;
  readonly boostId: string;
  readonly processedAt: Date;
}

export interface CreateBoostOrderServiceInput {
  readonly id?: string;
  readonly listingId: string;
  readonly userId: string;
  readonly plan: BoostPlan;
  readonly priceInr: number;
}

export interface ActivateBoostWebhookServiceInput {
  readonly boostId: string;
  readonly providerEventId: string;
  readonly currentPromotedCountOnPage?: number;
  readonly expectedVersion?: number;
}

export interface BoostIdServiceInput {
  readonly boostId: string;
  readonly expectedVersion?: number;
}

export interface FailBoostPaymentServiceInput extends BoostIdServiceInput {
  readonly reason?: string;
}

export interface TerminateBoostServiceInput extends BoostIdServiceInput {
  readonly reason: string;
  readonly refund?: boolean;
}

export interface BoostServiceResult {
  readonly boost: BoostSnapshot;
  readonly events: readonly DomainEvent[];
  readonly effects: readonly BoostSideEffect[];
}

export interface ActivateBoostWebhookResult extends BoostServiceResult {
  readonly deduplicated: boolean;
}

/**
 * Transactional repository contract for `BoostService` (`P2-DOM-02`).
 * Implementations must deduplicate payment webhook events by `providerEventId`
 * and perform atomic CAS updates on `BoostSnapshot`.
 */
export interface BoostTx {
  findListingContext(listingId: string): Promise<BoostListingContext | null>;
  findBoostForUpdate(boostId: string): Promise<BoostSnapshot | null>;
  findProcessedPaymentEvent(providerEventId: string): Promise<BoostPaymentEventRecord | null>;
  recordPaymentEvent(record: BoostPaymentEventRecord): Promise<void>;
  createBoost(snapshot: BoostSnapshot): Promise<BoostSnapshot>;
  updateBoostWithCas(
    boostId: string,
    expectedVersion: number,
    next: BoostSnapshot,
  ): Promise<BoostSnapshot | null>;
  applyListingBoost(
    listingId: string,
    boostId: string,
    plan: BoostPlan,
    boostedUntil: Date,
  ): Promise<void>;
  clearListingBoost(listingId: string, boostId: string): Promise<void>;
}

export interface BoostRepository {
  runInTransaction<T>(fn: (tx: BoostTx) => Promise<T>): Promise<T>;
}

export interface BoostServiceDeps {
  readonly repo: BoostRepository;
  readonly generateId?: () => string;
}

function defaultId(): string {
  return globalThis.crypto.randomUUID();
}

function assertVersionMatches(current: BoostSnapshot, expectedVersion?: number): void {
  if (expectedVersion !== undefined && current.version !== expectedVersion) {
    throw DomainError.conflict(
      `Boost version conflict: expected ${expectedVersion}, found ${current.version}`,
    );
  }
}

/**
 * Calculates the UTC boost expiry timestamp for a plan starting at `activatedAt`.
 */
export function calculateBoostExpiresAt(plan: BoostPlan, activatedAt: Date): Date {
  const durationDays = BOOST_PLAN_DURATIONS_DAYS[plan];
  return new Date(activatedAt.getTime() + durationDays * MS_PER_DAY);
}

/**
 * Returns canonical display/duration metadata for a `BoostPlan`.
 */
export function getBoostPlanMetadata(plan: BoostPlan): BoostPlanMetadata {
  return BOOST_PLAN_METADATA[plan];
}

/**
 * Returns canonical Pro tier upgrade quota and duration metadata.
 */
export function getProTierUpgradeMetadata(sku: ProTierSku = 'PRO_MONTHLY'): ProTierUpgradeMetadata {
  return PRO_TIER_UPGRADE_METADATA[sku];
}

/**
 * Enforces the `<= 2` promoted/boosted listings cap per pagination page while preserving
 * all organic items in their original order.
 */
export function capPromotedListingsPerPage<T>(
  items: readonly T[],
  isPromoted: (item: T) => boolean,
  maxPromoted: number = MAX_PROMOTED_PER_PAGE,
): readonly T[] {
  return capPromotedPerPage(items, isPromoted, maxPromoted);
}

/**
 * Transactional Boost & Promotion Service (`P2-DOM-02`).
 *
 * Wraps the pure `boostMachine` enforcing idempotent payment webhook activation
 * (deduplicating on `providerEventId`), plan duration calculation
 * (`BOOST_3D` / `BOOST_7D` / `TOP_7D`), Pro tier upgrade metadata, and `<= 2`
 * promoted-per-page pagination capping.
 */
export class BoostService {
  private readonly repo: BoostRepository;
  private readonly generateId: () => string;

  constructor(deps: BoostServiceDeps) {
    this.repo = deps.repo;
    this.generateId = deps.generateId ?? defaultId;
  }

  public createOrder(
    input: CreateBoostOrderServiceInput,
    ctx: MachineContext,
  ): Promise<BoostServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const listing = await tx.findListingContext(input.listingId);
      if (!listing) {
        throw DomainError.notFound(`Listing "${input.listingId}" not found`);
      }

      if (listing.sellerId !== input.userId) {
        throw DomainError.forbidden('Only the listing owner can purchase a boost');
      }

      const transition = createBoostOrder(
        {
          id: input.id ?? this.generateId(),
          listingId: listing.id,
          userId: input.userId,
          listingStatus: listing.status,
          plan: input.plan,
          priceInr: input.priceInr,
        },
        ctx,
      );

      const saved = await tx.createBoost(transition.state);
      return {
        boost: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  /**
   * Idempotently activates a boost order from a payment provider webhook event.
   * Deduplicates on `providerEventId` so duplicate deliveries return cleanly without
   * mutating state or emitting duplicate events.
   */
  public activateFromWebhook(
    input: ActivateBoostWebhookServiceInput,
    ctx: MachineContext,
  ): Promise<ActivateBoostWebhookResult> {
    const providerEventId = input.providerEventId.trim();
    if (providerEventId.length === 0) {
      return Promise.reject(
        DomainError.validation('providerEventId is required for webhook activation', [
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
        const existingBoost = await tx.findBoostForUpdate(alreadyProcessed.boostId);
        if (!existingBoost) {
          throw DomainError.notFound(`Boost "${alreadyProcessed.boostId}" not found`);
        }
        return {
          boost: existingBoost,
          deduplicated: true,
          events: [],
          effects: [],
        };
      }

      const current = await tx.findBoostForUpdate(input.boostId);
      if (!current) {
        throw DomainError.notFound(`Boost "${input.boostId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      if (current.status === 'ACTIVE' && current.paymentEventId === providerEventId) {
        await tx.recordPaymentEvent({
          providerEventId,
          boostId: current.id,
          processedAt: ctx.now,
        });
        return {
          boost: current,
          deduplicated: true,
          events: [],
          effects: [],
        };
      }

      const transition = transitionBoost(
        current,
        {
          type: 'ACTIVATE',
          paymentEventId: providerEventId,
          ...(input.currentPromotedCountOnPage !== undefined
            ? { currentPromotedCountOnPage: input.currentPromotedCountOnPage }
            : {}),
        },
        ctx,
      );

      const saved = await tx.updateBoostWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict activating boost ${current.id} at version ${current.version}`,
        );
      }

      await tx.recordPaymentEvent({
        providerEventId,
        boostId: saved.id,
        processedAt: ctx.now,
      });

      for (const effect of transition.effects) {
        if (effect.kind === 'APPLY_LISTING_BOOST') {
          await tx.applyListingBoost(
            effect.listingId,
            effect.boostId,
            effect.plan,
            new Date(effect.boostedUntil),
          );
        }
      }

      return {
        boost: saved,
        deduplicated: false,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public failPayment(
    input: FailBoostPaymentServiceInput,
    ctx: MachineContext,
  ): Promise<BoostServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findBoostForUpdate(input.boostId);
      if (!current) {
        throw DomainError.notFound(`Boost "${input.boostId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionBoost(
        current,
        {
          type: 'FAIL_PAYMENT',
          ...(input.reason !== undefined ? { reason: input.reason } : {}),
        },
        ctx,
      );

      const saved = await tx.updateBoostWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating boost ${current.id} at version ${current.version}`,
        );
      }

      return {
        boost: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public expireBoost(
    input: BoostIdServiceInput,
    ctx: MachineContext,
  ): Promise<BoostServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findBoostForUpdate(input.boostId);
      if (!current) {
        throw DomainError.notFound(`Boost "${input.boostId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionBoost(current, { type: 'EXPIRE' }, ctx);
      const saved = await tx.updateBoostWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict expiring boost ${current.id} at version ${current.version}`,
        );
      }

      for (const effect of transition.effects) {
        if (effect.kind === 'CLEAR_LISTING_BOOST') {
          await tx.clearListingBoost(effect.listingId, effect.boostId);
        }
      }

      return {
        boost: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public terminateBoost(
    input: TerminateBoostServiceInput,
    ctx: MachineContext,
  ): Promise<BoostServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findBoostForUpdate(input.boostId);
      if (!current) {
        throw DomainError.notFound(`Boost "${input.boostId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionBoost(
        current,
        {
          type: 'TERMINATE',
          reason: input.reason,
          ...(input.refund !== undefined ? { refund: input.refund } : {}),
        },
        ctx,
      );

      const saved = await tx.updateBoostWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict terminating boost ${current.id} at version ${current.version}`,
        );
      }

      for (const effect of transition.effects) {
        if (effect.kind === 'CLEAR_LISTING_BOOST') {
          await tx.clearListingBoost(effect.listingId, effect.boostId);
        }
      }

      return {
        boost: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }
}
