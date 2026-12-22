import type { ListingStatus } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent, type DomainEvent } from '../events/DomainEvent.js';
import {
  assertActiveUser,
  assertValidClock,
  createTransitionResult,
  resolveActor,
  type MachineContext,
  type TransitionResult,
} from './types.js';

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;

export const PARTNER_TYPES = [
  'MOVERS',
  'VEHICLE_INSPECTION',
  'PROPERTY_LEGAL_CHECK',
] as const;

export type PartnerType = (typeof PARTNER_TYPES)[number];

export const INSPECTION_PARTNER_TYPES = [
  'VEHICLE_INSPECTION',
  'PROPERTY_LEGAL_CHECK',
] as const;

export type InspectionPartnerType = (typeof INSPECTION_PARTNER_TYPES)[number];

export const PARTNER_ORDER_STATUSES = [
  'QUOTED',
  'BOOKED',
  'IN_PROGRESS',
  'COMPLETED',
  'SLA_BREACHED',
  'CANCELLED',
] as const;

export type PartnerOrderStatus = (typeof PARTNER_ORDER_STATUSES)[number];

/** Canonical badge label issued when vehicle/property inspection completes with `passed: true`. */
export const INSPECTED_BADGE_LABEL = 'Inspected' as const;

/** Default quote validity window in minutes (`60m`). */
export const PARTNER_QUOTE_TTL_MINUTES = 60;

/** Default partner SLA completion windows in hours per `PartnerType`. */
export const PARTNER_DEFAULT_SLA_HOURS: Readonly<Record<PartnerType, number>> = Object.freeze({
  MOVERS: 24,
  VEHICLE_INSPECTION: 48,
  PROPERTY_LEGAL_CHECK: 72,
});

/** Canonical deterministic base quote fees in INR per `PartnerType`. */
export const PARTNER_BASE_QUOTE_INR: Readonly<Record<PartnerType, number>> = Object.freeze({
  MOVERS: 1_500,
  VEHICLE_INSPECTION: 1_499,
  PROPERTY_LEGAL_CHECK: 4_999,
});

export interface CalculatePartnerQuoteInput {
  readonly partnerType: PartnerType;
  readonly distanceKm?: number;
  readonly floorsWithoutLift?: number;
  readonly fragileHandling?: boolean;
  readonly baseFeeOverrideInr?: number;
}

export interface PartnerQuoteBreakdown {
  readonly partnerType: PartnerType;
  readonly baseFeeInr: number;
  readonly distanceSurchargeInr: number;
  readonly handlingSurchargeInr: number;
  readonly totalPriceInr: number;
  readonly defaultSlaHours: number;
}

export interface PartnerInspectionOutcome {
  readonly passed: boolean;
  readonly reportUrl?: string | null;
  readonly summary?: string | null;
}

export interface PartnerOrderSnapshot {
  readonly id: string;
  readonly listingId: string;
  readonly conversationId: string | null;
  readonly requesterId: string;
  readonly sellerId: string;
  readonly partnerType: PartnerType;
  readonly partnerProviderKey: string;
  readonly externalOrderId: string | null;
  readonly status: PartnerOrderStatus;
  readonly quotedPriceInr: number;
  readonly quoteExpiresAt: Date;
  readonly scheduledAt: Date | null;
  readonly slaDueAt: Date | null;
  readonly slaBreachedAt: Date | null;
  readonly completedAt: Date | null;
  readonly cancelledAt: Date | null;
  readonly cancellationReason: string | null;
  readonly inspectionPassed: boolean | null;
  readonly inspectionReportUrl: string | null;
  readonly inspectionSummary: string | null;
  readonly inspectionBadgeIssued: boolean;
  readonly processedWebhookEventIds: readonly string[];
  readonly lastWebhookEventId: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly version: number;
}

export type PartnerOrderSideEffect =
  | {
      readonly kind: 'DISPATCH_PARTNER_BOOKING';
      readonly orderId: string;
      readonly listingId: string;
      readonly partnerProviderKey: string;
      readonly partnerType: PartnerType;
      readonly slaDueAt: string;
    }
  | {
      readonly kind: 'ISSUE_LISTING_INSPECTION_BADGE';
      readonly listingId: string;
      readonly orderId: string;
      readonly partnerType: InspectionPartnerType;
      readonly badgeLabel: typeof INSPECTED_BADGE_LABEL;
      readonly reportUrl: string | null;
      readonly issuedAt: string;
    }
  | {
      readonly kind: 'RECORD_PARTNER_SLA_BREACH';
      readonly orderId: string;
      readonly listingId: string;
      readonly partnerProviderKey: string;
      readonly partnerType: PartnerType;
      readonly slaDueAt: string;
      readonly breachedAt: string;
    }
  | {
      readonly kind: 'NOTIFY_PARTNER_ORDER_UPDATE';
      readonly orderId: string;
      readonly userId: string;
      readonly status: PartnerOrderStatus;
    };

export interface CreatePartnerQuoteInput {
  readonly id: string;
  readonly listingId: string;
  readonly conversationId?: string | null;
  readonly requesterId: string;
  readonly sellerId: string;
  readonly listingStatus: ListingStatus;
  readonly partnerType: PartnerType;
  readonly partnerProviderKey: string;
  readonly quotedPriceInr: number;
  readonly quoteTtlMinutes?: number;
}

export type PartnerOrderCommand =
  | {
      readonly type: 'BOOK';
      readonly scheduledAt?: Date | null;
      readonly slaHours?: number;
      readonly slaDueAt?: Date;
      readonly externalOrderId?: string | null;
    }
  | {
      readonly type: 'START_PROGRESS';
      readonly webhookEventId?: string;
      readonly externalOrderId?: string | null;
    }
  | {
      readonly type: 'COMPLETE';
      readonly webhookEventId?: string;
      readonly externalOrderId?: string | null;
      readonly passed?: boolean;
      readonly inspection?: PartnerInspectionOutcome | null;
    }
  | {
      readonly type: 'CHECK_SLA';
      readonly webhookEventId?: string;
    }
  | {
      readonly type: 'CANCEL';
      readonly reason?: string;
      readonly webhookEventId?: string;
    };

export interface PartnerSlaEvaluation {
  readonly applicable: boolean;
  readonly breached: boolean;
  readonly slaDueAt: Date | null;
  readonly overdueMs: number;
  readonly remainingMs: number | null;
}

export function isInspectionPartnerType(
  partnerType: PartnerType,
): partnerType is InspectionPartnerType {
  return partnerType === 'VEHICLE_INSPECTION' || partnerType === 'PROPERTY_LEGAL_CHECK';
}

function assertValidPartnerType(partnerType: PartnerType): void {
  if (!(PARTNER_TYPES as readonly string[]).includes(partnerType)) {
    throw DomainError.validation(`Unsupported partnerType "${String(partnerType)}"`, [
      {
        field: 'partnerType',
        issue: 'invalid_partner_type',
        message: 'partnerType must be MOVERS, VEHICLE_INSPECTION, or PROPERTY_LEGAL_CHECK',
      },
    ]);
  }
}

/**
 * Pure deterministic partner quote calculator for movers & vehicle/property inspections.
 */
export function calculatePartnerQuote(
  input: CalculatePartnerQuoteInput,
): PartnerQuoteBreakdown {
  assertValidPartnerType(input.partnerType);

  const baseFeeInr = input.baseFeeOverrideInr ?? PARTNER_BASE_QUOTE_INR[input.partnerType];
  if (!Number.isInteger(baseFeeInr) || baseFeeInr <= 0) {
    throw DomainError.validation('baseFeeOverrideInr must be a positive integer in INR', [
      {
        field: 'baseFeeOverrideInr',
        issue: 'invalid_base_fee',
        message: 'Base quote fee must be a positive whole-rupee integer',
      },
    ]);
  }

  let distanceSurchargeInr = 0;
  let handlingSurchargeInr = 0;

  if (input.partnerType === 'MOVERS') {
    const distanceKm = input.distanceKm ?? 0;
    if (!Number.isFinite(distanceKm) || distanceKm < 0) {
      throw DomainError.validation('distanceKm must be a non-negative number', [
        {
          field: 'distanceKm',
          issue: 'invalid_distance',
          message: 'distanceKm cannot be negative',
        },
      ]);
    }

    const floors = input.floorsWithoutLift ?? 0;
    if (!Number.isInteger(floors) || floors < 0) {
      throw DomainError.validation('floorsWithoutLift must be a non-negative integer', [
        {
          field: 'floorsWithoutLift',
          issue: 'invalid_floors',
          message: 'floorsWithoutLift must be an integer >= 0',
        },
      ]);
    }

    distanceSurchargeInr = Math.ceil(distanceKm) * 45;
    handlingSurchargeInr = floors * 200 + (input.fragileHandling ? 500 : 0);
  }

  const totalPriceInr = baseFeeInr + distanceSurchargeInr + handlingSurchargeInr;

  return Object.freeze({
    partnerType: input.partnerType,
    baseFeeInr,
    distanceSurchargeInr,
    handlingSurchargeInr,
    totalPriceInr,
    defaultSlaHours: PARTNER_DEFAULT_SLA_HOURS[input.partnerType],
  });
}

/**
 * Evaluates `order.slaDueAt` against `ctx.now` (`P4-DOM-01`).
 * Accepts either a `MachineContext` (`{ now: Date }`) or a raw `Date` for caller ergonomics.
 */
export function checkPartnerSla(
  order: Pick<PartnerOrderSnapshot, 'status' | 'slaDueAt' | 'slaBreachedAt'>,
  ctxOrNow: Pick<MachineContext, 'now'> | Date,
): PartnerSlaEvaluation {
  const now = ctxOrNow instanceof Date ? ctxOrNow : ctxOrNow.now;
  assertValidClock(now);

  if (order.status === 'SLA_BREACHED') {
    const overdueMs =
      order.slaDueAt !== null ? Math.max(0, now.getTime() - order.slaDueAt.getTime()) : 0;
    return Object.freeze({
      applicable: true,
      breached: true,
      slaDueAt: order.slaDueAt,
      overdueMs,
      remainingMs: 0,
    });
  }

  const isTrackedActive = order.status === 'BOOKED' || order.status === 'IN_PROGRESS';
  if (!isTrackedActive || order.slaDueAt === null) {
    return Object.freeze({
      applicable: false,
      breached: false,
      slaDueAt: order.slaDueAt,
      overdueMs: 0,
      remainingMs: null,
    });
  }

  const deltaMs = now.getTime() - order.slaDueAt.getTime();
  if (deltaMs >= 0) {
    return Object.freeze({
      applicable: true,
      breached: true,
      slaDueAt: order.slaDueAt,
      overdueMs: deltaMs,
      remainingMs: 0,
    });
  }

  return Object.freeze({
    applicable: true,
    breached: false,
    slaDueAt: order.slaDueAt,
    overdueMs: 0,
    remainingMs: Math.abs(deltaMs),
  });
}

function normalizeWebhookEventId(webhookEventId?: string): string | null {
  if (webhookEventId === undefined) {
    return null;
  }
  const trimmed = webhookEventId.trim();
  if (trimmed.length === 0) {
    throw DomainError.validation('webhookEventId cannot be empty when provided', [
      {
        field: 'webhookEventId',
        issue: 'empty_webhook_event_id',
        message: 'webhookEventId must be a non-empty string',
      },
    ]);
  }
  return trimmed;
}

function isDuplicateWebhookEvent(
  order: PartnerOrderSnapshot,
  webhookEventId: string | null,
): boolean {
  if (webhookEventId === null) {
    return false;
  }
  return order.processedWebhookEventIds.includes(webhookEventId);
}

function appendWebhookEventId(
  existing: readonly string[],
  webhookEventId: string | null,
): readonly string[] {
  if (webhookEventId === null || existing.includes(webhookEventId)) {
    return Object.freeze([...existing]);
  }
  return Object.freeze([...existing, webhookEventId]);
}

/**
 * Pure factory creating an initial `QUOTED` partner order (`P4-DOM-01`).
 */
export function createPartnerQuote(
  input: CreatePartnerQuoteInput,
  ctx: MachineContext,
): TransitionResult<PartnerOrderSnapshot, PartnerOrderSideEffect> {
  assertValidClock(ctx.now);
  assertValidPartnerType(input.partnerType);

  const actor = assertActiveUser(ctx);
  if (actor.userId !== input.requesterId) {
    throw DomainError.forbidden('Authenticated actor must match partner order requesterId');
  }

  if (input.listingStatus !== 'ACTIVE' && input.listingStatus !== 'RESERVED') {
    throw DomainError.invalidTransition(
      `Partner services require an ACTIVE or RESERVED listing (got ${input.listingStatus})`,
    );
  }

  const providerKey = input.partnerProviderKey.trim();
  if (providerKey.length === 0) {
    throw DomainError.validation('partnerProviderKey is required', [
      {
        field: 'partnerProviderKey',
        issue: 'required',
        message: 'partnerProviderKey must be a non-empty identifier',
      },
    ]);
  }

  if (!Number.isInteger(input.quotedPriceInr) || input.quotedPriceInr <= 0) {
    throw DomainError.validation('quotedPriceInr must be a positive whole-rupee integer', [
      {
        field: 'quotedPriceInr',
        issue: 'invalid_price',
        message: 'quotedPriceInr must be a positive integer',
      },
    ]);
  }

  const ttlMinutes = input.quoteTtlMinutes ?? PARTNER_QUOTE_TTL_MINUTES;
  if (!Number.isFinite(ttlMinutes) || ttlMinutes <= 0) {
    throw DomainError.validation('quoteTtlMinutes must be positive', [
      {
        field: 'quoteTtlMinutes',
        issue: 'invalid_ttl',
        message: 'quoteTtlMinutes must be greater than 0',
      },
    ]);
  }

  const quoteExpiresAt = new Date(ctx.now.getTime() + Math.round(ttlMinutes * MS_PER_MINUTE));

  const snapshot: PartnerOrderSnapshot = {
    id: input.id,
    listingId: input.listingId,
    conversationId: input.conversationId ?? null,
    requesterId: input.requesterId,
    sellerId: input.sellerId,
    partnerType: input.partnerType,
    partnerProviderKey: providerKey,
    externalOrderId: null,
    status: 'QUOTED',
    quotedPriceInr: input.quotedPriceInr,
    quoteExpiresAt,
    scheduledAt: null,
    slaDueAt: null,
    slaBreachedAt: null,
    completedAt: null,
    cancelledAt: null,
    cancellationReason: null,
    inspectionPassed: null,
    inspectionReportUrl: null,
    inspectionSummary: null,
    inspectionBadgeIssued: false,
    processedWebhookEventIds: Object.freeze([]),
    lastWebhookEventId: null,
    createdAt: ctx.now,
    updatedAt: ctx.now,
    version: 1,
  };

  const quotedEvent = createDomainEvent(
    'PartnerOrderQuoted',
    {
      orderId: snapshot.id,
      listingId: snapshot.listingId,
      partnerType: snapshot.partnerType,
      quotedPriceInr: snapshot.quotedPriceInr,
    },
    {
      now: ctx.now,
      aggregateType: 'PartnerOrder',
      aggregateId: snapshot.id,
      actorId: actor.userId,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: snapshot,
    events: [quotedEvent],
    effects: [],
  });
}

/**
 * Pure zero-I/O state machine transitioning `PartnerOrderSnapshot`:
 * `QUOTED -> BOOKED -> IN_PROGRESS -> COMPLETED | SLA_BREACHED | CANCELLED`
 */
export function transitionPartnerOrder(
  order: PartnerOrderSnapshot,
  command: PartnerOrderCommand,
  ctx: MachineContext,
): TransitionResult<PartnerOrderSnapshot, PartnerOrderSideEffect> {
  assertValidClock(ctx.now);

  switch (command.type) {
    case 'BOOK': {
      if (order.status !== 'QUOTED') {
        throw DomainError.invalidTransition(
          `Cannot book partner order in status ${order.status}`,
        );
      }

      const actor = assertActiveUser(ctx);
      const isAdmin = actor.role === 'ADMIN' || actor.kind === 'ADMIN';
      if (actor.userId !== order.requesterId && !isAdmin) {
        throw DomainError.forbidden('Only the quote requester can confirm booking');
      }

      if (ctx.now.getTime() >= order.quoteExpiresAt.getTime()) {
        throw DomainError.invalidTransition('Partner quote has expired; request a new quote');
      }

      const scheduledAt = command.scheduledAt ?? null;
      if (scheduledAt !== null) {
        assertValidClock(scheduledAt);
        if (scheduledAt.getTime() < ctx.now.getTime()) {
          throw DomainError.validation('scheduledAt cannot be in the past', [
            {
              field: 'scheduledAt',
              issue: 'past_schedule',
              message: 'scheduledAt must be >= current timestamp',
            },
          ]);
        }
      }

      let slaDueAt: Date;
      if (command.slaDueAt !== undefined) {
        assertValidClock(command.slaDueAt);
        slaDueAt = command.slaDueAt;
      } else {
        const slaHours = command.slaHours ?? PARTNER_DEFAULT_SLA_HOURS[order.partnerType];
        if (!Number.isFinite(slaHours) || slaHours <= 0) {
          throw DomainError.validation('slaHours must be positive', [
            {
              field: 'slaHours',
              issue: 'invalid_sla_hours',
              message: 'slaHours must be > 0',
            },
          ]);
        }
        const anchor = scheduledAt ?? ctx.now;
        slaDueAt = new Date(anchor.getTime() + Math.round(slaHours * MS_PER_HOUR));
      }

      if (slaDueAt.getTime() <= ctx.now.getTime()) {
        throw DomainError.validation('slaDueAt must be strictly in the future', [
          {
            field: 'slaDueAt',
            issue: 'past_sla_due_at',
            message: 'slaDueAt must be > current timestamp',
          },
        ]);
      }

      const nextState: PartnerOrderSnapshot = {
        ...order,
        status: 'BOOKED',
        scheduledAt,
        slaDueAt,
        externalOrderId: command.externalOrderId ?? order.externalOrderId,
        updatedAt: ctx.now,
        version: order.version + 1,
      };

      const bookedEvent = createDomainEvent(
        'PartnerOrderBooked',
        {
          orderId: order.id,
          listingId: order.listingId,
          partnerType: order.partnerType,
          slaDueAt: slaDueAt.toISOString(),
        },
        {
          now: ctx.now,
          aggregateType: 'PartnerOrder',
          aggregateId: order.id,
          actorId: actor.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [bookedEvent],
        effects: [
          {
            kind: 'DISPATCH_PARTNER_BOOKING',
            orderId: order.id,
            listingId: order.listingId,
            partnerProviderKey: order.partnerProviderKey,
            partnerType: order.partnerType,
            slaDueAt: slaDueAt.toISOString(),
          },
          {
            kind: 'NOTIFY_PARTNER_ORDER_UPDATE',
            orderId: order.id,
            userId: order.requesterId,
            status: 'BOOKED',
          },
        ],
      });
    }

    case 'START_PROGRESS': {
      const webhookId = normalizeWebhookEventId(command.webhookEventId);
      if (isDuplicateWebhookEvent(order, webhookId)) {
        return createTransitionResult({
          state: order,
          events: [],
          effects: [],
        });
      }

      if (order.status === 'IN_PROGRESS' && webhookId !== null) {
        const deduplicatedState: PartnerOrderSnapshot = {
          ...order,
          processedWebhookEventIds: appendWebhookEventId(order.processedWebhookEventIds, webhookId),
          lastWebhookEventId: webhookId,
        };
        return createTransitionResult({
          state: deduplicatedState,
          events: [],
          effects: [],
        });
      }

      if (order.status !== 'BOOKED') {
        throw DomainError.invalidTransition(
          `Cannot start partner order from status ${order.status}`,
        );
      }

      const nextState: PartnerOrderSnapshot = {
        ...order,
        status: 'IN_PROGRESS',
        externalOrderId: command.externalOrderId ?? order.externalOrderId,
        processedWebhookEventIds: appendWebhookEventId(order.processedWebhookEventIds, webhookId),
        lastWebhookEventId: webhookId ?? order.lastWebhookEventId,
        updatedAt: ctx.now,
        version: order.version + 1,
      };

      const inProgressEvent = createDomainEvent(
        'PartnerOrderInProgress',
        {
          orderId: order.id,
          listingId: order.listingId,
          partnerType: order.partnerType,
        },
        {
          now: ctx.now,
          aggregateType: 'PartnerOrder',
          aggregateId: order.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [inProgressEvent],
        effects: [
          {
            kind: 'NOTIFY_PARTNER_ORDER_UPDATE',
            orderId: order.id,
            userId: order.requesterId,
            status: 'IN_PROGRESS',
          },
        ],
      });
    }

    case 'COMPLETE': {
      const webhookId = normalizeWebhookEventId(command.webhookEventId);
      if (isDuplicateWebhookEvent(order, webhookId)) {
        return createTransitionResult({
          state: order,
          events: [],
          effects: [],
        });
      }

      if (order.status !== 'IN_PROGRESS') {
        throw DomainError.invalidTransition(
          `Cannot complete partner order from status ${order.status}`,
        );
      }

      const isInspection = isInspectionPartnerType(order.partnerType);
      const rawPassed = command.inspection?.passed ?? command.passed;

      if (isInspection && typeof rawPassed !== 'boolean') {
        throw DomainError.validation(
          'Inspection partner completion requires a boolean passed outcome',
          [
            {
              field: 'passed',
              issue: 'inspection_outcome_required',
              message: 'Vehicle and property legal inspections must report passed: true | false',
            },
          ],
        );
      }

      const inspectionPassed = isInspection ? (rawPassed as boolean) : null;
      const inspectionBadgeIssued = isInspection && inspectionPassed === true;
      const reportUrl = isInspection ? (command.inspection?.reportUrl ?? null) : null;
      const summary = isInspection ? (command.inspection?.summary ?? null) : null;

      const nextState: PartnerOrderSnapshot = {
        ...order,
        status: 'COMPLETED',
        externalOrderId: command.externalOrderId ?? order.externalOrderId,
        completedAt: ctx.now,
        inspectionPassed,
        inspectionReportUrl: reportUrl,
        inspectionSummary: summary,
        inspectionBadgeIssued,
        processedWebhookEventIds: appendWebhookEventId(order.processedWebhookEventIds, webhookId),
        lastWebhookEventId: webhookId ?? order.lastWebhookEventId,
        updatedAt: ctx.now,
        version: order.version + 1,
      };

      const events: DomainEvent[] = [
        createDomainEvent(
          'PartnerOrderCompleted',
          {
            orderId: order.id,
            listingId: order.listingId,
            partnerType: order.partnerType,
            inspectionPassed,
            inspectionBadgeIssued,
          },
          {
            now: ctx.now,
            aggregateType: 'PartnerOrder',
            aggregateId: order.id,
            ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
          },
        ),
        ...(inspectionBadgeIssued && isInspection
          ? [
              createDomainEvent(
                'ListingInspectionBadgeIssued',
                {
                  listingId: order.listingId,
                  orderId: order.id,
                  partnerType: order.partnerType,
                },
                {
                  now: ctx.now,
                  aggregateType: 'Listing',
                  aggregateId: order.listingId,
                  ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
                },
              ),
            ]
          : []),
      ];

      const effects: PartnerOrderSideEffect[] = [
        ...(inspectionBadgeIssued && isInspection
          ? [
              {
                kind: 'ISSUE_LISTING_INSPECTION_BADGE' as const,
                listingId: order.listingId,
                orderId: order.id,
                partnerType: order.partnerType,
                badgeLabel: INSPECTED_BADGE_LABEL,
                reportUrl,
                issuedAt: ctx.now.toISOString(),
              },
            ]
          : []),
        {
          kind: 'NOTIFY_PARTNER_ORDER_UPDATE',
          orderId: order.id,
          userId: order.requesterId,
          status: 'COMPLETED',
        },
      ];

      return createTransitionResult({
        state: nextState,
        events,
        effects,
      });
    }

    case 'CHECK_SLA': {
      const webhookId = normalizeWebhookEventId(command.webhookEventId);
      if (isDuplicateWebhookEvent(order, webhookId)) {
        return createTransitionResult({
          state: order,
          events: [],
          effects: [],
        });
      }

      if (order.status !== 'BOOKED' && order.status !== 'IN_PROGRESS') {
        throw DomainError.invalidTransition(
          `Cannot mark SLA breached for partner order in status ${order.status}`,
        );
      }

      const evaluation = checkPartnerSla(order, ctx);
      if (!evaluation.breached || evaluation.slaDueAt === null) {
        throw DomainError.invalidTransition(
          'Partner order SLA due timestamp has not been breached yet',
        );
      }

      const slaDueIso = evaluation.slaDueAt.toISOString();
      const nextState: PartnerOrderSnapshot = {
        ...order,
        status: 'SLA_BREACHED',
        slaBreachedAt: ctx.now,
        processedWebhookEventIds: appendWebhookEventId(order.processedWebhookEventIds, webhookId),
        lastWebhookEventId: webhookId ?? order.lastWebhookEventId,
        updatedAt: ctx.now,
        version: order.version + 1,
      };

      const slaEvent = createDomainEvent(
        'PartnerOrderSlaBreached',
        {
          orderId: order.id,
          listingId: order.listingId,
          partnerType: order.partnerType,
          slaDueAt: slaDueIso,
        },
        {
          now: ctx.now,
          aggregateType: 'PartnerOrder',
          aggregateId: order.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [slaEvent],
        effects: [
          {
            kind: 'RECORD_PARTNER_SLA_BREACH',
            orderId: order.id,
            listingId: order.listingId,
            partnerProviderKey: order.partnerProviderKey,
            partnerType: order.partnerType,
            slaDueAt: slaDueIso,
            breachedAt: ctx.now.toISOString(),
          },
          {
            kind: 'NOTIFY_PARTNER_ORDER_UPDATE',
            orderId: order.id,
            userId: order.requesterId,
            status: 'SLA_BREACHED',
          },
        ],
      });
    }

    case 'CANCEL': {
      const webhookId = normalizeWebhookEventId(command.webhookEventId);
      if (isDuplicateWebhookEvent(order, webhookId)) {
        return createTransitionResult({
          state: order,
          events: [],
          effects: [],
        });
      }

      if (
        order.status !== 'QUOTED' &&
        order.status !== 'BOOKED' &&
        order.status !== 'IN_PROGRESS'
      ) {
        throw DomainError.invalidTransition(
          `Cannot cancel partner order in status ${order.status}`,
        );
      }

      const actor = resolveActor(ctx);
      const isAutomatedOrStaff =
        webhookId !== null ||
        actor.kind === 'SYSTEM_WORKER' ||
        actor.kind === 'ADMIN' ||
        actor.kind === 'MODERATOR' ||
        actor.role === 'ADMIN' ||
        actor.role === 'MODERATOR';

      if (!isAutomatedOrStaff) {
        const activeUser = assertActiveUser(actor);
        if (activeUser.userId !== order.requesterId && activeUser.userId !== order.sellerId) {
          throw DomainError.forbidden('Only the order requester or listing seller can cancel');
        }
      }

      const reason = command.reason?.trim() || 'CANCELLED';
      const nextState: PartnerOrderSnapshot = {
        ...order,
        status: 'CANCELLED',
        cancelledAt: ctx.now,
        cancellationReason: reason,
        processedWebhookEventIds: appendWebhookEventId(order.processedWebhookEventIds, webhookId),
        lastWebhookEventId: webhookId ?? order.lastWebhookEventId,
        updatedAt: ctx.now,
        version: order.version + 1,
      };

      const cancelledEvent = createDomainEvent(
        'PartnerOrderCancelled',
        {
          orderId: order.id,
          listingId: order.listingId,
          partnerType: order.partnerType,
          reason,
        },
        {
          now: ctx.now,
          aggregateType: 'PartnerOrder',
          aggregateId: order.id,
          ...(actor.userId !== undefined ? { actorId: actor.userId } : {}),
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [cancelledEvent],
        effects: [
          {
            kind: 'NOTIFY_PARTNER_ORDER_UPDATE',
            orderId: order.id,
            userId: order.requesterId,
            status: 'CANCELLED',
          },
        ],
      });
    }
  }
}
