import crypto from 'node:crypto';
import {
  RESERVATION_HOLD_WINDOW_HOURS,
  ReservationService,
  assertReservationsComplianceApproved,
  type MachineContext,
  type ReservationListingContext,
  type ReservationPaymentEventRecord,
  type ReservationRepository,
  type ReservationSnapshot,
  type ReservationStatus,
  type ReservationTx,
} from '@sellox/domain';
import {
  ReservationHoldDtoSchema,
  ReservationRefundReasonSchema,
  type CreateReservationHoldRequest,
  type PaymentProvider,
  type RefundReservationRequest,
  type ReleaseReservationRequest,
  type ReservationHoldDto,
  type ReservationRefundReason,
} from '@sellox/contracts';
import type { ListingStatus, UserRole } from '@sellox/contracts/core';
import {
  Prisma,
  type PrismaClient,
  type ReservationHold,
} from '@sellox/db';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { mapDomainErrorToApiError } from '../listings/service.js';
import type { RedisLike } from '../../plugins/redis.js';

export const CaptureReservationRequestSchema = z
  .object({
    providerEventId: z.string().trim().min(1).max(128).optional(),
    providerPaymentId: z.string().trim().min(1).max(128).nullable().optional(),
    holdDurationHours: z
      .number()
      .int()
      .min(1)
      .max(RESERVATION_HOLD_WINDOW_HOURS)
      .optional(),
    expectedVersion: z.number().int().positive().optional(),
  })
  .default({});
export type CaptureReservationRequest = z.infer<
  typeof CaptureReservationRequestSchema
>;

interface StoredReservationMeta {
  conversationId: string;
  listingPriceInr: number;
  provider: PaymentProvider;
  providerPaymentId: string | null;
  capturedAt: string | null;
  buyerReleaseApproved: boolean;
  sellerReleaseApproved: boolean;
  refundReason: ReservationRefundReason | null;
  cancellationReason: string | null;
  version: number;
}

type ReservationHoldWithListing = ReservationHold & {
  readonly listing: {
    readonly priceInr: number;
  };
};

/**
 * Strictly fail-closed compliance evaluation (`00 D-17`, `P4-API-02`).
 * Returns `true` ONLY when `process.env.RESERVATIONS_COMPLIANCE_APPROVED === 'true'`
 * (or an explicit test override returns `true`).
 */
export function isReservationsComplianceApproved(
  override?: boolean | (() => boolean),
): boolean {
  if (override !== undefined) {
    return typeof override === 'function' ? override() === true : override === true;
  }
  return process.env.RESERVATIONS_COMPLIANCE_APPROVED === 'true';
}

export function enforceReservationsComplianceGate(
  override?: boolean | (() => boolean),
): void {
  try {
    assertReservationsComplianceApproved(
      isReservationsComplianceApproved(override),
    );
  } catch (err) {
    mapDomainErrorToApiError(err);
  }
}

function reservationMetaRedisKey(reservationId: string): string {
  return `rsv:meta:${reservationId}`;
}

function normalizeReservationStatus(raw: string): ReservationStatus {
  switch (raw) {
    case 'PENDING_CAPTURE':
    case 'PENDING':
      return 'PENDING_CAPTURE';
    case 'HELD':
      return 'HELD';
    case 'RELEASED_TO_SELLER':
      return 'RELEASED_TO_SELLER';
    case 'REFUNDED_TO_BUYER':
      return 'REFUNDED_TO_BUYER';
    case 'EXPIRED':
      return 'EXPIRED';
    case 'CANCELLED':
      return 'CANCELLED';
    default:
      return 'PENDING_CAPTURE';
  }
}

function inferDefaultVersion(status: ReservationStatus): number {
  if (status === 'PENDING_CAPTURE') return 1;
  if (status === 'HELD') return 2;
  return 3;
}

function buildUserContext(
  userId: string,
  role: UserRole,
  now: Date,
  requestId?: string,
): MachineContext {
  return {
    now,
    actorId: userId,
    actorRole: role,
    ...(requestId !== undefined ? { requestId } : {}),
    actor: {
      kind: role === 'ADMIN' ? 'ADMIN' : role === 'MODERATOR' ? 'MODERATOR' : 'USER',
      userId,
      role,
      userStatus: 'ACTIVE',
      phoneVerified: true,
    },
  };
}

export interface ReservationsApiServiceDeps {
  readonly prisma: PrismaClient;
  readonly redis: RedisLike;
  readonly reservationService?: ReservationService;
  readonly complianceApproved?: boolean | (() => boolean);
  readonly checkoutBaseUrl?: string;
  readonly now?: () => Date;
}

export class ReservationsApiService {
  private readonly prisma: PrismaClient;
  private readonly redis: RedisLike;
  private readonly reservationService: ReservationService;
  private readonly complianceGate: boolean | (() => boolean) | undefined;
  private readonly checkoutBaseUrl: string;
  private readonly getNow: () => Date;

  private readonly pendingCreateMeta = new Map<
    string,
    {
      readonly conversationId: string;
      readonly dbConversationId: string | null;
      readonly provider: PaymentProvider;
      readonly providerOrderId: string;
    }
  >();

  constructor(deps: ReservationsApiServiceDeps) {
    this.prisma = deps.prisma;
    this.redis = deps.redis;
    this.complianceGate = deps.complianceApproved;
    this.checkoutBaseUrl = (
      deps.checkoutBaseUrl ?? 'https://pay.onwaymarket.in/reservations'
    ).replace(/\/+$/, '');
    this.getNow = deps.now ?? (() => new Date());

    this.reservationService =
      deps.reservationService ??
      new ReservationService({
        repo: this.createPrismaRepository(),
        complianceApproved: () =>
          isReservationsComplianceApproved(this.complianceGate),
      });
  }

  private async loadMeta(
    row: ReservationHoldWithListing,
  ): Promise<StoredReservationMeta> {
    const status = normalizeReservationStatus(row.status);
    const cached = await this.redis.get(reservationMetaRedisKey(row.id));
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as Partial<StoredReservationMeta>;
        const parsedReason = parsed.refundReason
          ? ReservationRefundReasonSchema.safeParse(parsed.refundReason)
          : null;
        return {
          conversationId:
            typeof parsed.conversationId === 'string'
              ? parsed.conversationId
              : (row.conversationId ?? row.id),
          listingPriceInr:
            typeof parsed.listingPriceInr === 'number' && parsed.listingPriceInr > 0
              ? parsed.listingPriceInr
              : Math.max(row.listing.priceInr, row.amountInr * 20),
          provider:
            parsed.provider === 'RAZORPAY' ||
            parsed.provider === 'STRIPE' ||
            parsed.provider === 'MANUAL_TEST'
              ? parsed.provider
              : 'RAZORPAY',
          providerPaymentId:
            typeof parsed.providerPaymentId === 'string'
              ? parsed.providerPaymentId
              : null,
          capturedAt:
            typeof parsed.capturedAt === 'string' ? parsed.capturedAt : null,
          buyerReleaseApproved: Boolean(parsed.buyerReleaseApproved),
          sellerReleaseApproved: Boolean(parsed.sellerReleaseApproved),
          refundReason: parsedReason?.success ? parsedReason.data : null,
          cancellationReason:
            typeof parsed.cancellationReason === 'string'
              ? parsed.cancellationReason
              : null,
          version:
            typeof parsed.version === 'number' && parsed.version >= 1
              ? parsed.version
              : inferDefaultVersion(status),
        };
      } catch {
        // Fall through to DB-derived metadata
      }
    }

    return {
      conversationId: row.conversationId ?? row.id,
      listingPriceInr: Math.max(row.listing.priceInr, row.amountInr * 20),
      provider: 'RAZORPAY',
      providerPaymentId: null,
      capturedAt:
        status !== 'PENDING_CAPTURE' && row.providerEventId !== null
          ? row.updatedAt.toISOString()
          : null,
      buyerReleaseApproved: status === 'RELEASED_TO_SELLER',
      sellerReleaseApproved: status === 'RELEASED_TO_SELLER',
      refundReason: status === 'REFUNDED_TO_BUYER' ? 'MUTUAL_CANCELLATION' : null,
      cancellationReason: null,
      version: inferDefaultVersion(status),
    };
  }

  private async saveMeta(
    reservationId: string,
    meta: StoredReservationMeta,
  ): Promise<void> {
    await this.redis.set(
      reservationMetaRedisKey(reservationId),
      JSON.stringify(meta),
      'EX',
      14 * 86_400,
    );
  }

  private async toSnapshot(
    row: ReservationHoldWithListing,
  ): Promise<ReservationSnapshot> {
    const status = normalizeReservationStatus(row.status);
    const meta = await this.loadMeta(row);
    const settledAt = row.releasedAt ?? row.refundedAt ?? null;

    return {
      id: row.id,
      listingId: row.listingId,
      conversationId: row.conversationId ?? meta.conversationId,
      buyerId: row.buyerId,
      sellerId: row.sellerId,
      listingPriceInr: meta.listingPriceInr,
      amountInr: row.amountInr,
      status,
      providerPaymentId: meta.providerPaymentId,
      captureEventId: row.providerEventId,
      buyerReleaseApproved: meta.buyerReleaseApproved,
      sellerReleaseApproved: meta.sellerReleaseApproved,
      refundIssued:
        status === 'REFUNDED_TO_BUYER' || row.refundedAt !== null,
      refundReason: meta.refundReason,
      cancellationReason: meta.cancellationReason,
      capturedAt: meta.capturedAt ? new Date(meta.capturedAt) : null,
      holdExpiresAt: row.expiresAt,
      settledAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      version: meta.version,
    };
  }

  private createPrismaRepository(): ReservationRepository {
    return {
      runInTransaction: async <T>(
        fn: (tx: ReservationTx) => Promise<T>,
      ): Promise<T> => {
        return this.prisma.$transaction(async (prismaTx) => {
          const txAdapter: ReservationTx = {
            findListingForUpdate: async (
              listingId: string,
            ): Promise<ReservationListingContext | null> => {
              const rows = await prismaTx.$queryRaw<
                Array<{
                  id: string;
                  seller_id: string;
                  status: ListingStatus;
                  price_inr: number;
                }>
              >(Prisma.sql`
                SELECT id, seller_id, status, price_inr
                FROM public.listings
                WHERE id = ${listingId}::uuid
                  AND deleted_at IS NULL
                FOR UPDATE
              `);
              const hit = rows[0];
              if (!hit) {
                return null;
              }
              return {
                id: hit.id,
                sellerId: hit.seller_id,
                status: hit.status,
                priceInr: hit.price_inr,
              };
            },

            findActiveReservationForListing: async (
              listingId: string,
            ): Promise<ReservationSnapshot | null> => {
              const now = this.getNow();
              const row = await prismaTx.reservationHold.findFirst({
                where: {
                  listingId,
                  status: { in: ['PENDING_CAPTURE', 'PENDING', 'HELD'] },
                  expiresAt: { gt: now },
                },
                include: {
                  listing: { select: { priceInr: true } },
                },
                orderBy: { createdAt: 'desc' },
              });
              return row ? this.toSnapshot(row) : null;
            },

            findReservationForUpdate: async (
              reservationId: string,
            ): Promise<ReservationSnapshot | null> => {
              await prismaTx.$queryRaw(
                Prisma.sql`SELECT id FROM public.reservation_holds WHERE id = ${reservationId}::uuid FOR UPDATE`,
              );
              const row = await prismaTx.reservationHold.findUnique({
                where: { id: reservationId },
                include: {
                  listing: { select: { priceInr: true } },
                },
              });
              return row ? this.toSnapshot(row) : null;
            },

            findExpiredReservations: async (
              now: Date,
              limit: number,
            ): Promise<readonly ReservationSnapshot[]> => {
              const rows = await prismaTx.reservationHold.findMany({
                where: {
                  status: { in: ['PENDING_CAPTURE', 'PENDING', 'HELD'] },
                  expiresAt: { lte: now },
                },
                include: {
                  listing: { select: { priceInr: true } },
                },
                orderBy: { expiresAt: 'asc' },
                take: limit,
              });
              return Promise.all(rows.map((r) => this.toSnapshot(r)));
            },

            findProcessedPaymentEvent: async (
              providerEventId: string,
            ): Promise<ReservationPaymentEventRecord | null> => {
              const hit = await prismaTx.reservationHold.findUnique({
                where: { providerEventId },
                select: { id: true, updatedAt: true },
              });
              if (!hit) {
                return null;
              }
              return {
                providerEventId,
                reservationId: hit.id,
                processedAt: hit.updatedAt,
              };
            },

            recordPaymentEvent: async (
              _record: ReservationPaymentEventRecord,
            ): Promise<void> => {
              // `providerEventId` is stored atomically on `reservation_holds.provider_event_id` (@unique)
            },

            createReservation: async (
              snapshot: ReservationSnapshot,
            ): Promise<ReservationSnapshot> => {
              const pending = this.pendingCreateMeta.get(snapshot.id);
              const providerOrderId =
                pending?.providerOrderId ??
                `order_rsv_${snapshot.id.replace(/-/g, '').slice(0, 16)}`;

              const created = await prismaTx.reservationHold.create({
                data: {
                  id: snapshot.id,
                  listingId: snapshot.listingId,
                  conversationId: pending ? pending.dbConversationId : snapshot.conversationId,
                  buyerId: snapshot.buyerId,
                  sellerId: snapshot.sellerId,
                  amountInr: snapshot.amountInr,
                  status: snapshot.status,
                  providerOrderId,
                  providerEventId: snapshot.captureEventId,
                  expiresAt: snapshot.holdExpiresAt,
                  releasedAt: null,
                  refundedAt: null,
                },
                include: {
                  listing: { select: { priceInr: true } },
                },
              });

              await this.saveMeta(created.id, {
                conversationId:
                  pending?.conversationId ??
                  snapshot.conversationId ??
                  created.id,
                listingPriceInr: snapshot.listingPriceInr,
                provider: pending?.provider ?? 'RAZORPAY',
                providerPaymentId: snapshot.providerPaymentId,
                capturedAt: null,
                buyerReleaseApproved: false,
                sellerReleaseApproved: false,
                refundReason: null,
                cancellationReason: null,
                version: snapshot.version,
              });

              return this.toSnapshot(created);
            },

            updateReservationWithCas: async (
              reservationId: string,
              expectedVersion: number,
              next: ReservationSnapshot,
            ): Promise<ReservationSnapshot | null> => {
              const currentRow = await prismaTx.reservationHold.findUnique({
                where: { id: reservationId },
                include: {
                  listing: { select: { priceInr: true } },
                },
              });
              if (!currentRow) {
                return null;
              }
              const currentMeta = await this.loadMeta(currentRow);
              if (currentMeta.version !== expectedVersion) {
                return null;
              }

              const releasedAt =
                next.status === 'RELEASED_TO_SELLER'
                  ? (next.settledAt ?? this.getNow())
                  : null;
              const refundedAt =
                next.status === 'REFUNDED_TO_BUYER' ||
                (next.refundIssued && next.status !== 'RELEASED_TO_SELLER')
                  ? (next.settledAt ?? this.getNow())
                  : null;

              const updated = await prismaTx.reservationHold.update({
                where: { id: reservationId },
                data: {
                  status: next.status,
                  providerEventId: next.captureEventId,
                  expiresAt: next.holdExpiresAt,
                  releasedAt,
                  refundedAt,
                },
                include: {
                  listing: { select: { priceInr: true } },
                },
              });

              const parsedRefundReason = next.refundReason
                ? ReservationRefundReasonSchema.safeParse(next.refundReason)
                : null;

              await this.saveMeta(updated.id, {
                ...currentMeta,
                providerPaymentId:
                  next.providerPaymentId ?? currentMeta.providerPaymentId,
                capturedAt: next.capturedAt
                  ? next.capturedAt.toISOString()
                  : currentMeta.capturedAt,
                buyerReleaseApproved: next.buyerReleaseApproved,
                sellerReleaseApproved: next.sellerReleaseApproved,
                refundReason: parsedRefundReason?.success
                  ? parsedRefundReason.data
                  : currentMeta.refundReason,
                cancellationReason:
                  next.cancellationReason ?? currentMeta.cancellationReason,
                version: next.version,
              });

              return this.toSnapshot(updated);
            },

            lockListingAsReserved: async (
              listingId: string,
              _reservationId: string,
              holdExpiresAt: Date,
            ): Promise<void> => {
              await prismaTx.listing.update({
                where: { id: listingId },
                data: {
                  status: 'RESERVED',
                  reservedUntil: holdExpiresAt,
                },
              });
            },

            unlockListingReservation: async (
              listingId: string,
              _reservationId: string,
              markListingSold: boolean,
            ): Promise<void> => {
              const now = this.getNow();
              await prismaTx.listing.update({
                where: { id: listingId },
                data: markListingSold
                  ? {
                      status: 'SOLD',
                      soldAt: now,
                      reservedUntil: null,
                    }
                  : {
                      status: 'ACTIVE',
                      reservedUntil: null,
                    },
              });
            },
          };

          return fn(txAdapter);
        });
      },
    };
  }

  private async mapRowToDto(
    row: ReservationHoldWithListing,
  ): Promise<ReservationHoldDto> {
    const meta = await this.loadMeta(row);
    const status = normalizeReservationStatus(row.status);

    return ReservationHoldDtoSchema.parse({
      id: row.id,
      listingId: row.listingId,
      conversationId: row.conversationId ?? meta.conversationId,
      buyerId: row.buyerId,
      sellerId: row.sellerId,
      listingPriceInr: meta.listingPriceInr,
      holdAmountInr: row.amountInr,
      currency: 'INR',
      status,
      provider: meta.provider,
      providerOrderId: row.providerOrderId,
      providerEscrowRef: meta.providerPaymentId,
      complianceGateEnabled: true,
      checkoutUrl:
        status === 'PENDING_CAPTURE'
          ? `${this.checkoutBaseUrl}/${row.id}/checkout`
          : null,
      expiresAt: row.expiresAt.toISOString(),
      capturedAt: meta.capturedAt,
      releasedAt: row.releasedAt ? row.releasedAt.toISOString() : null,
      refundedAt: row.refundedAt ? row.refundedAt.toISOString() : null,
      refundReason: meta.refundReason,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    });
  }

  public async createHold(
    buyerUserId: string,
    role: UserRole,
    body: CreateReservationHoldRequest,
    requestId?: string,
  ): Promise<ReservationHoldDto> {
    enforceReservationsComplianceGate(this.complianceGate);
    const now = this.getNow();

    // Check whether `conversationId` exists in `conversations`; if so, validate ownership
    const existingConv = await this.prisma.conversation.findUnique({
      where: { id: body.conversationId },
      select: { id: true, listingId: true, buyerId: true },
    });
    if (existingConv) {
      if (existingConv.listingId !== body.listingId) {
        throw new ApiHttpError(
          'VALIDATION_ERROR',
          'conversationId does not belong to the requested listingId',
        );
      }
      if (existingConv.buyerId !== buyerUserId) {
        throw new ApiHttpError(
          'FORBIDDEN',
          'Only the conversation buyer can place a reservation hold',
        );
      }
    }

    // Verify caller's declared listingPriceInr matches persisted listing price when listing exists
    const listingCheck = await this.prisma.listing.findFirst({
      where: { id: body.listingId, deletedAt: null },
      select: { id: true, priceInr: true },
    });
    if (!listingCheck) {
      throw new ApiHttpError('NOT_FOUND', `Listing '${body.listingId}' not found`);
    }
    if (listingCheck.priceInr !== body.listingPriceInr) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        `Declared listingPriceInr (₹${body.listingPriceInr}) does not match current listing price (₹${listingCheck.priceInr})`,
        {
          details: [
            {
              field: 'listingPriceInr',
              issue: 'price_mismatch',
              message: 'listingPriceInr must match the current listing price',
            },
          ],
        },
      );
    }

    const reservationId = crypto.randomUUID();
    const holdWindowHours = Math.min(
      body.holdDurationHours,
      RESERVATION_HOLD_WINDOW_HOURS,
    );
    const providerOrderId = `order_rsv_${reservationId.replace(/-/g, '').slice(0, 16)}`;

    this.pendingCreateMeta.set(reservationId, {
      conversationId: body.conversationId,
      dbConversationId: existingConv ? existingConv.id : null,
      provider: body.provider,
      providerOrderId,
    });

    try {
      await this.reservationService.createReservation(
        {
          id: reservationId,
          listingId: body.listingId,
          conversationId: existingConv ? existingConv.id : body.conversationId,
          buyerId: buyerUserId,
          amountInr: body.holdAmountInr,
          holdWindowHours,
          complianceApproved: isReservationsComplianceApproved(
            this.complianceGate,
          ),
        },
        buildUserContext(buyerUserId, role, now, requestId),
      );

      const saved = await this.prisma.reservationHold.findUniqueOrThrow({
        where: { id: reservationId },
        include: { listing: { select: { priceInr: true } } },
      });
      return this.mapRowToDto(saved);
    } catch (err) {
      mapDomainErrorToApiError(err);
    } finally {
      this.pendingCreateMeta.delete(reservationId);
    }
  }

  public async getHoldById(
    reservationId: string,
    actorUserId: string,
    actorRole: UserRole,
  ): Promise<ReservationHoldDto> {
    enforceReservationsComplianceGate(this.complianceGate);

    const row = await this.prisma.reservationHold.findUnique({
      where: { id: reservationId },
      include: { listing: { select: { priceInr: true } } },
    });
    if (!row) {
      throw new ApiHttpError(
        'NOT_FOUND',
        `Reservation '${reservationId}' not found`,
      );
    }

    const isStaff = actorRole === 'ADMIN' || actorRole === 'MODERATOR';
    if (!isStaff && row.buyerId !== actorUserId && row.sellerId !== actorUserId) {
      throw new ApiHttpError(
        'FORBIDDEN',
        'Only the reservation buyer, seller, or staff can view this hold',
      );
    }

    return this.mapRowToDto(row);
  }

  public async captureHold(
    reservationId: string,
    actorUserId: string,
    actorRole: UserRole,
    body: CaptureReservationRequest,
    requestId?: string,
  ): Promise<ReservationHoldDto> {
    enforceReservationsComplianceGate(this.complianceGate);
    const now = this.getNow();

    const existing = await this.prisma.reservationHold.findUnique({
      where: { id: reservationId },
      select: { id: true, buyerId: true },
    });
    if (!existing) {
      throw new ApiHttpError(
        'NOT_FOUND',
        `Reservation '${reservationId}' not found`,
      );
    }

    const isAdmin = actorRole === 'ADMIN';
    if (!isAdmin && existing.buyerId !== actorUserId) {
      throw new ApiHttpError(
        'FORBIDDEN',
        'Only the reservation buyer or payment gateway/admin can capture this hold',
      );
    }

    const providerEventId =
      body.providerEventId ?? `evt_cap_${reservationId.replace(/-/g, '').slice(0, 20)}`;
    const providerPaymentId =
      body.providerPaymentId ?? `pay_rsv_${reservationId.replace(/-/g, '').slice(0, 16)}`;

    try {
      await this.reservationService.capturePayment(
        {
          reservationId,
          providerEventId,
          providerPaymentId,
          ...(body.holdDurationHours !== undefined
            ? { holdWindowHours: body.holdDurationHours }
            : {}),
          ...(body.expectedVersion !== undefined
            ? { expectedVersion: body.expectedVersion }
            : {}),
          complianceApproved: isReservationsComplianceApproved(
            this.complianceGate,
          ),
        },
        buildUserContext(actorUserId, actorRole, now, requestId),
      );

      const updated = await this.prisma.reservationHold.findUniqueOrThrow({
        where: { id: reservationId },
        include: { listing: { select: { priceInr: true } } },
      });
      return this.mapRowToDto(updated);
    } catch (err) {
      mapDomainErrorToApiError(err);
    }
  }

  public async releaseHold(
    reservationId: string,
    actorUserId: string,
    actorRole: UserRole,
    body: ReleaseReservationRequest,
    requestId?: string,
  ): Promise<ReservationHoldDto> {
    enforceReservationsComplianceGate(this.complianceGate);
    const now = this.getNow();

    try {
      await this.reservationService.releaseToSeller(
        {
          reservationId,
          ...(body.expectedVersion !== undefined
            ? { expectedVersion: body.expectedVersion }
            : {}),
          markListingSold: true,
        },
        buildUserContext(actorUserId, actorRole, now, requestId),
      );

      const updated = await this.prisma.reservationHold.findUniqueOrThrow({
        where: { id: reservationId },
        include: { listing: { select: { priceInr: true } } },
      });
      return this.mapRowToDto(updated);
    } catch (err) {
      mapDomainErrorToApiError(err);
    }
  }

  public async refundHold(
    reservationId: string,
    actorUserId: string,
    actorRole: UserRole,
    body: RefundReservationRequest,
    requestId?: string,
  ): Promise<ReservationHoldDto> {
    enforceReservationsComplianceGate(this.complianceGate);
    const now = this.getNow();

    try {
      await this.reservationService.refundToBuyer(
        {
          reservationId,
          reason: body.reason,
          ...(body.expectedVersion !== undefined
            ? { expectedVersion: body.expectedVersion }
            : {}),
        },
        buildUserContext(actorUserId, actorRole, now, requestId),
      );

      const updated = await this.prisma.reservationHold.findUniqueOrThrow({
        where: { id: reservationId },
        include: { listing: { select: { priceInr: true } } },
      });
      return this.mapRowToDto(updated);
    } catch (err) {
      mapDomainErrorToApiError(err);
    }
  }
}

