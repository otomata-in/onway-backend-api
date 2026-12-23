import crypto from 'node:crypto';
import type {
  ActiveBoostSummaryDto,
  BoostCheckoutResponse,
  BoostPlan,
  BoostPlanDto,
  BoostPlansListResponse,
  CreateBoostCheckoutRequest,
  MeBoostsResponse,
  PaymentWebhookPayloadDto,
} from '@sellox/contracts';
import type { BoostStatus, ListingStatus, PaymentStatus, Prisma, PrismaClient } from '@sellox/db';
import {
  BOOST_PLAN_METADATA,
  BoostService,
  DomainError,
  type BoostListingContext,
  type BoostPaymentEventRecord,
  type BoostRepository,
  type BoostSnapshot,
  type BoostTx,
  type MachineContext,
} from '@sellox/domain';
import { ApiHttpError } from '../../plugins/error-handler.js';

export interface BoostsApiServiceDeps {
  readonly prisma: PrismaClient;
  readonly boostService?: BoostService;
  readonly now?: () => Date;
}

const BOOST_PLAN_PRICES_INR: Readonly<Record<BoostPlan, number>> = Object.freeze({
  BOOST_3D: 99,
  BOOST_7D: 199,
  TOP_7D: 399,
  REFERRAL_5D: 0,
});

export function getBoostPlansCatalog(): BoostPlanDto[] {
  return [
    {
      plan: 'BOOST_3D',
      name: { en: BOOST_PLAN_METADATA.BOOST_3D.label, ml: '3-ദിവസ ബൂസ്റ്റ്' },
      description: {
        en: 'Higher placement in local search results for 3 days.',
        ml: '3 ദിവസത്തേക്ക് തിരയൽ ഫലങ്ങളിൽ മികച്ച സ്ഥാനം.',
      },
      durationDays: BOOST_PLAN_METADATA.BOOST_3D.durationDays,
      priceInr: BOOST_PLAN_PRICES_INR.BOOST_3D,
      currency: 'INR',
      features: ['3 days boosted visibility', 'Highlighted card badge'],
      recommended: false,
    },
    {
      plan: 'BOOST_7D',
      name: { en: BOOST_PLAN_METADATA.BOOST_7D.label, ml: '7-ദിവസ ബൂസ്റ്റ്' },
      description: {
        en: 'Higher placement in local search results for 7 days.',
        ml: '7 ദിവസത്തേക്ക് തിരയൽ ഫലങ്ങളിൽ മികച്ച സ്ഥാനം.',
      },
      durationDays: BOOST_PLAN_METADATA.BOOST_7D.durationDays,
      priceInr: BOOST_PLAN_PRICES_INR.BOOST_7D,
      currency: 'INR',
      features: ['7 days boosted visibility', 'Highlighted card badge', 'Priority alert matching'],
      recommended: true,
    },
    {
      plan: 'TOP_7D',
      name: { en: BOOST_PLAN_METADATA.TOP_7D.label, ml: '7-ദിവസ ടോപ്പ് പ്ലേസ്‌മെന്റ്' },
      description: {
        en: 'Top sponsored slot placement for 7 days (max 2 per page).',
        ml: '7 ദിവസത്തേക്ക് തിരയൽ ഫലങ്ങളുടെ മുകളിൽ.',
      },
      durationDays: BOOST_PLAN_METADATA.TOP_7D.durationDays,
      priceInr: BOOST_PLAN_PRICES_INR.TOP_7D,
      currency: 'INR',
      features: ['7 days top placement', 'Featured badge', 'Up to 3x more enquiries'],
      recommended: false,
    },
  ];
}

function mapDomainErrorToHttp(err: unknown): never {
  if (err instanceof ApiHttpError) {
    throw err;
  }
  if (err instanceof DomainError) {
    throw new ApiHttpError(err.code, err.message, {
      ...(err.details ? { details: err.details } : {}),
      cause: err,
    });
  }
  throw err;
}

function toDomainBoostStatus(status: BoostStatus): BoostSnapshot['status'] {
  if (status === 'CANCELLED') return 'FAILED';
  if (status === 'REFUNDED') return 'TERMINATED';
  return status;
}

function toPrismaBoostStatus(status: BoostSnapshot['status']): BoostStatus {
  if (status === 'FAILED') return 'CANCELLED';
  if (status === 'TERMINATED') return 'REFUNDED';
  return status;
}

function mapPrismaBoostToSnapshot(row: {
  id: string;
  listingId: string;
  userId: string;
  plan: BoostPlan;
  status: BoostStatus;
  amountInr: number;
  providerPaymentId: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  version: number;
}): BoostSnapshot {
  return {
    id: row.id,
    listingId: row.listingId,
    userId: row.userId,
    plan: row.plan,
    status: toDomainBoostStatus(row.status),
    priceInr: row.amountInr,
    paymentEventId: row.providerPaymentId,
    activatedAt: row.startsAt,
    expiresAt: row.endsAt,
    terminatedAt: null,
    terminationReason: null,
    version: row.version,
  };
}

/**
 * Prisma-backed transactional `BoostRepository` with `FOR UPDATE` locking,
 * `PaymentWebhookEvent` deduplication by `providerEventId`, and CAS updates.
 */
export function createPrismaBoostRepository(prisma: PrismaClient): BoostRepository {
  return {
    runInTransaction<T>(fn: (tx: BoostTx) => Promise<T>): Promise<T> {
      return prisma.$transaction(async (ptx) => {
        const repoTx: BoostTx = {
          async findListingContext(listingId: string): Promise<BoostListingContext | null> {
            const row = await ptx.listing.findUnique({
              where: { id: listingId },
              select: { id: true, sellerId: true, status: true },
            });
            return row ?? null;
          },

          async findBoostForUpdate(boostId: string): Promise<BoostSnapshot | null> {
            const rows = await ptx.$queryRaw<
              Array<{
                id: string;
                listing_id: string;
                user_id: string;
                plan: BoostPlan;
                status: BoostStatus;
                amount_inr: number;
                provider_payment_id: string | null;
                starts_at: Date | null;
                ends_at: Date | null;
                version: number;
              }>
            >`SELECT id, listing_id, user_id, plan, status, amount_inr, provider_payment_id, starts_at, ends_at, version FROM public.boosts WHERE id = ${boostId}::uuid FOR UPDATE`;
            const row = rows[0];
            if (!row) {
              return null;
            }
            return mapPrismaBoostToSnapshot({
              id: row.id,
              listingId: row.listing_id,
              userId: row.user_id,
              plan: row.plan,
              status: row.status,
              amountInr: row.amount_inr,
              providerPaymentId: row.provider_payment_id,
              startsAt: row.starts_at,
              endsAt: row.ends_at,
              version: row.version,
            });
          },

          async findProcessedPaymentEvent(
            providerEventId: string,
          ): Promise<BoostPaymentEventRecord | null> {
            const ev = await ptx.paymentWebhookEvent.findUnique({
              where: { eventId: providerEventId },
              select: { eventId: true, boostId: true, processedAt: true },
            });
            if (!ev || !ev.boostId) {
              return null;
            }
            return {
              providerEventId: ev.eventId,
              boostId: ev.boostId,
              processedAt: ev.processedAt,
            };
          },

          async recordPaymentEvent(record: BoostPaymentEventRecord): Promise<void> {
            await ptx.paymentWebhookEvent.upsert({
              where: { eventId: record.providerEventId },
              create: {
                eventId: record.providerEventId,
                provider: 'razorpay',
                eventType: 'payment.captured',
                boostId: record.boostId,
                paymentStatus: 'PAID',
                payloadJson: { providerEventId: record.providerEventId } as Prisma.InputJsonValue,
                processedAt: record.processedAt,
              },
              update: {},
            });
          },

          async createBoost(snapshot: BoostSnapshot): Promise<BoostSnapshot> {
            const created = await ptx.boost.create({
              data: {
                id: snapshot.id,
                listingId: snapshot.listingId,
                userId: snapshot.userId,
                plan: snapshot.plan,
                status: toPrismaBoostStatus(snapshot.status),
                paymentStatus: 'PENDING',
                amountInr: snapshot.priceInr,
                provider: 'razorpay',
                providerOrderId: `order_${snapshot.id.replaceAll('-', '').slice(0, 20)}`,
                version: snapshot.version,
              },
            });
            return {
              ...snapshot,
              id: created.id,
              version: created.version,
            };
          },

          async updateBoostWithCas(
            boostId: string,
            expectedVersion: number,
            next: BoostSnapshot,
          ): Promise<BoostSnapshot | null> {
            const paymentStatus: PaymentStatus =
              next.status === 'ACTIVE'
                ? 'PAID'
                : next.status === 'FAILED'
                  ? 'FAILED'
                  : 'PENDING';
            const res = await ptx.boost.updateMany({
              where: { id: boostId, version: expectedVersion },
              data: {
                status: toPrismaBoostStatus(next.status),
                paymentStatus,
                providerPaymentId: next.paymentEventId,
                startsAt: next.activatedAt,
                endsAt: next.expiresAt,
                version: { increment: 1 },
              },
            });
            if (res.count === 0) {
              return null;
            }
            return {
              ...next,
              version: expectedVersion + 1,
            };
          },

          async applyListingBoost(
            listingId: string,
            _boostId: string,
            plan: BoostPlan,
            boostedUntil: Date,
          ): Promise<void> {
            await ptx.listing.update({
              where: { id: listingId },
              data: {
                boostPlan: plan,
                boostedUntil,
              },
            });
          },

          async clearListingBoost(listingId: string, _boostId: string): Promise<void> {
            await ptx.listing.update({
              where: { id: listingId },
              data: {
                boostPlan: null,
                boostedUntil: null,
              },
            });
          },
        };

        return fn(repoTx);
      });
    },
  };
}

function buildContext(userId: string, role: string, now: Date): MachineContext {
  return {
    now,
    actorId: userId,
    actorRole: role === 'ADMIN' || role === 'MODERATOR' ? role : 'USER',
  };
}

export class BoostsApiService {
  private readonly prisma: PrismaClient;
  private readonly boostService: BoostService;
  private readonly now: () => Date;

  constructor(deps: BoostsApiServiceDeps) {
    this.prisma = deps.prisma;
    this.boostService =
      deps.boostService ??
      new BoostService({ repo: createPrismaBoostRepository(deps.prisma) });
    this.now = deps.now ?? (() => new Date());
  }

  public listPlans(): BoostPlansListResponse {
    return { plans: getBoostPlansCatalog() };
  }

  public async createCheckout(
    userId: string,
    role: string,
    body: CreateBoostCheckoutRequest,
  ): Promise<BoostCheckoutResponse> {
    const now = this.now();
    const priceInr = BOOST_PLAN_PRICES_INR[body.plan];

    try {
      const result = await this.boostService.createOrder(
        {
          listingId: body.listingId,
          userId,
          plan: body.plan,
          priceInr,
        },
        buildContext(userId, role, now),
      );

      const providerOrderId = `order_${result.boost.id.replaceAll('-', '').slice(0, 20)}`;
      const expiresAt = new Date(now.getTime() + 30 * 60_000).toISOString();

      return {
        boostId: result.boost.id,
        paymentId: crypto.randomUUID(),
        listingId: result.boost.listingId,
        plan: result.boost.plan,
        provider: body.provider,
        providerOrderId,
        amountInr: priceInr,
        currency: 'INR',
        status: 'PENDING',
        checkoutUrl: null,
        expiresAt,
      };
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  public async listMyBoosts(userId: string): Promise<MeBoostsResponse> {
    const rows = await this.prisma.boost.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        listing: {
          select: { publicCode: true, title: true, status: true },
        },
      },
    });

    const mapped: ActiveBoostSummaryDto[] = rows.map((row) => ({
      id: row.id,
      listingId: row.listingId,
      listingPublicCode: row.listing.publicCode,
      listingTitle: row.listing.title,
      plan: row.plan,
      status: row.status,
      paymentStatus: row.paymentStatus,
      amountInr: row.amountInr,
      startsAt: row.startsAt ? row.startsAt.toISOString() : null,
      endsAt: row.endsAt ? row.endsAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    }));

    return {
      active: mapped.filter((b) => b.status === 'ACTIVE'),
      history: mapped.filter((b) => b.status !== 'ACTIVE'),
    };
  }

  public async processPaymentWebhook(
    payload: PaymentWebhookPayloadDto,
  ): Promise<{ deduplicated: boolean; boostId: string | null }> {
    const now = this.now();
    const existingEvent = await this.prisma.paymentWebhookEvent.findUnique({
      where: { eventId: payload.eventId },
      select: { eventId: true, boostId: true },
    });

    if (existingEvent) {
      return { deduplicated: true, boostId: existingEvent.boostId ?? null };
    }

    const boost = await this.prisma.boost.findUnique({
      where: { providerOrderId: payload.providerOrderId },
      select: { id: true, userId: true },
    });

    if (!boost) {
      await this.prisma.paymentWebhookEvent.create({
        data: {
          eventId: payload.eventId,
          provider: payload.provider.toLowerCase(),
          eventType: payload.eventType,
          boostId: null,
          paymentStatus: payload.status,
          payloadJson: payload as unknown as Prisma.InputJsonValue,
          processedAt: now,
        },
      });
      return { deduplicated: false, boostId: null };
    }

    const ctx: MachineContext = {
      now,
      actorId: boost.userId,
      actorRole: 'ADMIN',
    };

    try {
      if (payload.eventType === 'payment.captured' || payload.eventType === 'order.paid') {
        const result = await this.boostService.activateFromWebhook(
          {
            boostId: boost.id,
            providerEventId: payload.eventId,
          },
          ctx,
        );
        return { deduplicated: result.deduplicated, boostId: result.boost.id };
      }

      if (payload.eventType === 'payment.failed') {
        await this.boostService.failPayment(
          {
            boostId: boost.id,
            reason: 'Payment failed via webhook',
          },
          ctx,
        );
      }

      await this.prisma.paymentWebhookEvent.upsert({
        where: { eventId: payload.eventId },
        create: {
          eventId: payload.eventId,
          provider: payload.provider.toLowerCase(),
          eventType: payload.eventType,
          boostId: boost.id,
          paymentStatus: payload.status,
          payloadJson: payload as unknown as Prisma.InputJsonValue,
          processedAt: now,
        },
        update: {},
      });

      return { deduplicated: false, boostId: boost.id };
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }
}

export type { ListingStatus };
