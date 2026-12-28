import {
  OFFER_DEFAULT_EXPIRY_HOURS,
  type AcceptOfferRequest,
  type CounterOfferRequest,
  type CreateOfferRequest,
  type DeclineOfferRequest,
  type OfferActionResponse,
  type OfferSummaryDto,
  type WithdrawOfferRequest,
} from '@sellox/contracts';
import type { DealStage, ListingStatus, OfferStatus, PrismaClient } from '@sellox/db';
import {
  DomainError,
  type MachineContext,
  type OfferConversationContext,
  type OfferListingContext,
  type OfferRepository,
  OfferService,
  type OfferSnapshot,
  type OfferTx,
} from '@sellox/domain';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { Broadcaster } from '../../realtime/broadcaster.js';
import { dispatchNotification } from '../notifications/dispatcher.js';

export interface OffersApiServiceDeps {
  readonly prisma: PrismaClient;
  readonly offerService?: OfferService;
  readonly queues?: QueueRegistry;
  readonly broadcaster?: Broadcaster;
  readonly now?: () => Date;
}

function formatInrAmount(amountInr: number): string {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amountInr)}`;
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

function mapPrismaOfferToSnapshot(
  row: {
    id: string;
    conversationId: string;
    listingId: string | null;
    senderId: string;
    amountInr: number;
    exchangeText: string | null;
    status: OfferStatus;
    counterOfId: string | null;
    expiresAt: Date;
    respondedAt: Date | null;
    version: number;
  },
  conv: { listingId: string; buyerId: string; sellerId: string },
): OfferSnapshot {
  return {
    id: row.id,
    listingId: row.listingId ?? conv.listingId,
    conversationId: row.conversationId,
    buyerId: conv.buyerId,
    sellerId: conv.sellerId,
    proposerId: row.senderId,
    parentOfferId: row.counterOfId,
    amountInr: row.amountInr,
    exchangeNote: row.exchangeText,
    status: row.status,
    round: 1,
    expiresAt: row.expiresAt,
    respondedAt: row.respondedAt,
    version: row.version,
  };
}

function mapSnapshotToDto(
  snapshot: OfferSnapshot,
  meta?: { note?: string | null; createdAt?: Date },
): OfferSummaryDto {
  return {
    id: snapshot.id,
    conversationId: snapshot.conversationId,
    senderId: snapshot.proposerId,
    amountInr: snapshot.amountInr,
    note: meta?.note ?? null,
    exchangeText: snapshot.exchangeNote ?? null,
    status: snapshot.status,
    counterOfId: snapshot.parentOfferId,
    expiresAt: snapshot.expiresAt.toISOString(),
    createdAt: (meta?.createdAt ?? new Date()).toISOString(),
    respondedAt: snapshot.respondedAt ? snapshot.respondedAt.toISOString() : null,
  };
}

/**
 * Prisma-backed transactional `OfferRepository` matching `@sellox/domain`'s `OfferService`.
 */
export function createPrismaOfferRepository(prisma: PrismaClient): OfferRepository {
  return {
    runInTransaction<T>(fn: (tx: OfferTx) => Promise<T>): Promise<T> {
      return prisma.$transaction(async (ptx) => {
        const repoTx: OfferTx = {
          async findListingForUpdate(listingId: string): Promise<OfferListingContext | null> {
            const rows = await ptx.$queryRaw<
              Array<{ id: string; seller_id: string; status: ListingStatus; price_inr: number }>
            >`SELECT id, seller_id, status, price_inr FROM public.listings WHERE id = ${listingId}::uuid AND deleted_at IS NULL FOR UPDATE`;
            const row = rows[0];
            if (!row) {
              return null;
            }
            return {
              id: row.id,
              sellerId: row.seller_id,
              status: row.status,
              priceInr: row.price_inr,
            };
          },

          async findConversationById(
            conversationId: string,
          ): Promise<OfferConversationContext | null> {
            const row = await ptx.conversation.findUnique({
              where: { id: conversationId },
              select: { id: true, listingId: true, buyerId: true, sellerId: true },
            });
            return row ?? null;
          },

          async findOfferForUpdate(offerId: string): Promise<OfferSnapshot | null> {
            const rows = await ptx.$queryRaw<
              Array<{
                id: string;
                conversation_id: string;
                listing_id: string | null;
                sender_id: string;
                amount_inr: number;
                exchange_text: string | null;
                status: OfferStatus;
                counter_of_id: string | null;
                expires_at: Date;
                responded_at: Date | null;
                version: number;
              }>
            >`SELECT id, conversation_id, listing_id, sender_id, amount_inr, exchange_text, status, counter_of_id, expires_at, responded_at, version FROM public.offers WHERE id = ${offerId}::uuid FOR UPDATE`;
            const row = rows[0];
            if (!row) {
              return null;
            }
            const conv = await ptx.conversation.findUnique({
              where: { id: row.conversation_id },
              select: { listingId: true, buyerId: true, sellerId: true },
            });
            if (!conv) {
              return null;
            }
            return mapPrismaOfferToSnapshot(
              {
                id: row.id,
                conversationId: row.conversation_id,
                listingId: row.listing_id,
                senderId: row.sender_id,
                amountInr: row.amount_inr,
                exchangeText: row.exchange_text,
                status: row.status,
                counterOfId: row.counter_of_id,
                expiresAt: row.expires_at,
                respondedAt: row.responded_at,
                version: row.version,
              },
              conv,
            );
          },

          async findAcceptedOfferForListing(listingId: string): Promise<OfferSnapshot | null> {
            const row = await ptx.offer.findFirst({
              where: { listingId, status: 'ACCEPTED' },
              include: {
                conversation: {
                  select: { listingId: true, buyerId: true, sellerId: true },
                },
              },
            });
            if (!row) {
              return null;
            }
            return mapPrismaOfferToSnapshot(row, row.conversation);
          },

          async createOffer(snapshot: OfferSnapshot): Promise<OfferSnapshot> {
            const created = await ptx.offer.create({
              data: {
                id: snapshot.id,
                conversationId: snapshot.conversationId,
                listingId: snapshot.listingId,
                senderId: snapshot.proposerId,
                amountInr: snapshot.amountInr,
                exchangeText: snapshot.exchangeNote,
                status: snapshot.status,
                counterOfId: snapshot.parentOfferId,
                expiresAt: snapshot.expiresAt,
                respondedAt: snapshot.respondedAt,
                version: snapshot.version,
              },
            });
            return {
              ...snapshot,
              id: created.id,
              version: created.version,
            };
          },

          async updateOfferWithCas(
            offerId: string,
            expectedVersion: number,
            next: OfferSnapshot,
          ): Promise<OfferSnapshot | null> {
            const res = await ptx.offer.updateMany({
              where: { id: offerId, version: expectedVersion },
              data: {
                status: next.status,
                respondedAt: next.respondedAt,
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

          async cancelCompetingPendingOffers(
            listingId: string,
            acceptedOfferId: string,
            now: Date,
          ): Promise<number> {
            const res = await ptx.offer.updateMany({
              where: {
                listingId,
                id: { not: acceptedOfferId },
                status: { in: ['PENDING', 'COUNTERED'] },
              },
              data: {
                status: 'DECLINED',
                respondedAt: now,
                version: { increment: 1 },
              },
            });
            return res.count;
          },

          async reserveListing(listingId: string, _offerId: string, now: Date): Promise<void> {
            await ptx.listing.update({
              where: { id: listingId },
              data: {
                status: 'RESERVED',
                updatedAt: now,
                version: { increment: 1 },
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

function computeExpiryHours(body: { expiresInHours?: number; expiresAt?: string }, now: Date): number {
  if (body.expiresAt) {
    const diffMs = Date.parse(body.expiresAt) - now.getTime();
    if (Number.isFinite(diffMs) && diffMs > 0) {
      return Math.max(1, Math.min(168, Math.ceil(diffMs / 3_600_000)));
    }
  }
  return body.expiresInHours ?? OFFER_DEFAULT_EXPIRY_HOURS;
}

/**
 * Structured Offers API Service (`P2-API-01`).
 * Delegates negotiation state transitions to `@sellox/domain` `OfferService`.
 */
export class OffersApiService {
  private readonly prisma: PrismaClient;
  private readonly offerService: OfferService;
  private readonly queues?: QueueRegistry;
  private readonly broadcaster?: Broadcaster;
  private readonly now: () => Date;

  constructor(deps: OffersApiServiceDeps) {
    this.prisma = deps.prisma;
    this.offerService =
      deps.offerService ??
      new OfferService({ repo: createPrismaOfferRepository(deps.prisma) });
    if (deps.queues !== undefined) {
      this.queues = deps.queues;
    }
    if (deps.broadcaster !== undefined) {
      this.broadcaster = deps.broadcaster;
    }
    this.now = deps.now ?? (() => new Date());
  }

  private async notifyOffer(input: {
    readonly recipientId: string;
    readonly type: 'OFFER_RECEIVED' | 'OFFER_UPDATED';
    readonly titleEn: string;
    readonly titleMl: string;
    readonly bodyEn: string;
    readonly bodyMl: string;
    readonly conversationId: string;
    readonly offerId: string;
    readonly listingId: string;
    readonly amountInr: number;
    readonly status?: string;
  }): Promise<void> {
    try {
      await dispatchNotification(
        {
          prisma: this.prisma,
          ...(this.broadcaster !== undefined ? { broadcaster: this.broadcaster } : {}),
          ...(this.queues !== undefined ? { queues: this.queues } : {}),
        },
        {
          userId: input.recipientId,
          type: input.type,
          titleEn: input.titleEn,
          titleMl: input.titleMl,
          bodyEn: input.bodyEn,
          bodyMl: input.bodyMl,
          deepLink: `sellox://deals/${input.conversationId}`,
          entityType: 'conversation',
          entityId: input.conversationId,
          data: {
            offerId: input.offerId,
            listingId: input.listingId,
            conversationId: input.conversationId,
            amountInr: input.amountInr,
            ...(input.status !== undefined ? { status: input.status } : {}),
          },
        },
      );
    } catch {
      // Non-fatal notification dispatch failure
    }
  }

  public async listConversationOffers(
    conversationId: string,
    viewerId: string,
  ): Promise<OfferSummaryDto[]> {
    const conv = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { id: true, buyerId: true, sellerId: true },
    });
    if (!conv) {
      throw new ApiHttpError('NOT_FOUND', `Conversation "${conversationId}" not found`);
    }
    if (conv.buyerId !== viewerId && conv.sellerId !== viewerId) {
      throw new ApiHttpError('FORBIDDEN', 'Only conversation participants can view offers');
    }

    const rows = await this.prisma.offer.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        conversationId: true,
        senderId: true,
        amountInr: true,
        note: true,
        exchangeText: true,
        status: true,
        counterOfId: true,
        expiresAt: true,
        createdAt: true,
        respondedAt: true,
      },
    });

    return rows.map((row) => ({
      id: row.id,
      conversationId: row.conversationId,
      senderId: row.senderId,
      amountInr: row.amountInr,
      note: row.note,
      exchangeText: row.exchangeText,
      status: row.status,
      counterOfId: row.counterOfId,
      expiresAt: row.expiresAt.toISOString(),
      createdAt: row.createdAt.toISOString(),
      respondedAt: row.respondedAt ? row.respondedAt.toISOString() : null,
    }));
  }

  public async createOffer(
    conversationId: string,
    userId: string,
    role: string,
    body: CreateOfferRequest,
  ): Promise<OfferActionResponse> {
    const conv = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { id: true, listingId: true, buyerId: true, sellerId: true, dealStage: true },
    });
    if (!conv) {
      throw new ApiHttpError('NOT_FOUND', `Conversation "${conversationId}" not found`);
    }
    if (conv.buyerId !== userId && conv.sellerId !== userId) {
      throw new ApiHttpError('FORBIDDEN', 'Only conversation participants can submit offers');
    }

    const now = this.now();
    const expiryHours = computeExpiryHours(body, now);

    try {
      const result = await this.offerService.submitOffer(
        {
          listingId: conv.listingId,
          conversationId: conv.id,
          buyerId: userId,
          amountInr: body.amountInr,
          exchangeNote: body.exchangeText ?? null,
          expiryHours,
        },
        buildContext(userId, role, now),
      );

      if (body.note !== undefined) {
        await this.prisma.offer
          .update({
            where: { id: result.offer.id },
            data: { note: body.note },
          })
          .catch(() => undefined);
      }

      const recipientId = userId === conv.buyerId ? conv.sellerId : conv.buyerId;
      const formattedAmount = formatInrAmount(result.offer.amountInr);
      await this.notifyOffer({
        recipientId,
        type: 'OFFER_RECEIVED',
        titleEn: `New offer of ${formattedAmount}`,
        titleMl: `${formattedAmount} പുതിയ ഓഫർ`,
        bodyEn: `You received a new offer of ${formattedAmount}.`,
        bodyMl: `നിങ്ങൾക്ക് ${formattedAmount} പുതിയ ഓഫർ ലഭിച്ചു.`,
        conversationId: conv.id,
        offerId: result.offer.id,
        listingId: result.offer.listingId,
        amountInr: result.offer.amountInr,
      });

      return {
        offer: mapSnapshotToDto(result.offer, { note: body.note ?? null, createdAt: now }),
        dealStage: (conv.dealStage === 'ENQUIRY' ? 'NEGOTIATING' : conv.dealStage) as DealStage,
      };
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  public async acceptOffer(
    offerId: string,
    userId: string,
    role: string,
    _body: AcceptOfferRequest = {},
  ): Promise<OfferActionResponse> {
    const now = this.now();
    try {
      const result = await this.offerService.acceptOffer(
        { offerId },
        buildContext(userId, role, now),
      );

      const recipientId =
        userId === result.offer.buyerId ? result.offer.sellerId : result.offer.buyerId;
      const formattedAmount = formatInrAmount(result.offer.amountInr);
      await this.notifyOffer({
        recipientId,
        type: 'OFFER_UPDATED',
        titleEn: `Offer accepted (${formattedAmount})`,
        titleMl: `ഓഫർ സ്വീകരിച്ചു (${formattedAmount})`,
        bodyEn: `Your offer of ${formattedAmount} was accepted.`,
        bodyMl: `${formattedAmount} ഓഫർ സ്വീകരിച്ചു.`,
        conversationId: result.offer.conversationId,
        offerId: result.offer.id,
        listingId: result.offer.listingId,
        amountInr: result.offer.amountInr,
        status: 'ACCEPTED',
      });

      return {
        offer: mapSnapshotToDto(result.offer, { createdAt: now }),
        dealStage: 'AGREED',
      };
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  public async declineOffer(
    offerId: string,
    userId: string,
    role: string,
    _body: DeclineOfferRequest = {},
  ): Promise<OfferActionResponse> {
    const now = this.now();
    try {
      const result = await this.offerService.declineOffer(
        { offerId },
        buildContext(userId, role, now),
      );

      const recipientId =
        userId === result.offer.buyerId ? result.offer.sellerId : result.offer.buyerId;
      const formattedAmount = formatInrAmount(result.offer.amountInr);
      await this.notifyOffer({
        recipientId,
        type: 'OFFER_UPDATED',
        titleEn: `Offer declined (${formattedAmount})`,
        titleMl: `ഓഫർ നിരസിച്ചു (${formattedAmount})`,
        bodyEn: `Your offer of ${formattedAmount} was declined.`,
        bodyMl: `${formattedAmount} ഓഫർ നിരസിച്ചു.`,
        conversationId: result.offer.conversationId,
        offerId: result.offer.id,
        listingId: result.offer.listingId,
        amountInr: result.offer.amountInr,
        status: 'DECLINED',
      });

      return {
        offer: mapSnapshotToDto(result.offer, { createdAt: now }),
      };
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  public async counterOffer(
    offerId: string,
    userId: string,
    role: string,
    body: CounterOfferRequest,
  ): Promise<OfferActionResponse> {
    const now = this.now();
    const expiryHours = computeExpiryHours(body, now);
    try {
      const result = await this.offerService.counterOffer(
        {
          offerId,
          amountInr: body.amountInr,
          exchangeNote: body.exchangeText ?? null,
          expiryHours,
        },
        buildContext(userId, role, now),
      );

      const counter = result.counterOffer;
      const recipientId = userId === counter.buyerId ? counter.sellerId : counter.buyerId;
      const formattedAmount = formatInrAmount(counter.amountInr);
      await this.notifyOffer({
        recipientId,
        type: 'OFFER_UPDATED',
        titleEn: `Counter offer received (${formattedAmount})`,
        titleMl: `കൗണ്ടർ ഓഫർ ലഭിച്ചു (${formattedAmount})`,
        bodyEn: `A counter offer of ${formattedAmount} was proposed.`,
        bodyMl: `${formattedAmount} കൗണ്ടർ ഓഫർ നിർദ്ദേശിച്ചു.`,
        conversationId: counter.conversationId,
        offerId: counter.id,
        listingId: counter.listingId,
        amountInr: counter.amountInr,
        status: 'COUNTERED',
      });

      return {
        offer: mapSnapshotToDto(result.counterOffer, { note: body.note ?? null, createdAt: now }),
        dealStage: 'NEGOTIATING',
      };
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  public async withdrawOffer(
    offerId: string,
    userId: string,
    role: string,
    _body: WithdrawOfferRequest = {},
  ): Promise<OfferActionResponse> {
    const now = this.now();
    try {
      const result = await this.offerService.withdrawOffer(
        { offerId },
        buildContext(userId, role, now),
      );

      const recipientId =
        userId === result.offer.buyerId ? result.offer.sellerId : result.offer.buyerId;
      const formattedAmount = formatInrAmount(result.offer.amountInr);
      await this.notifyOffer({
        recipientId,
        type: 'OFFER_UPDATED',
        titleEn: `Offer withdrawn (${formattedAmount})`,
        titleMl: `ഓഫർ പിൻവലിച്ചു (${formattedAmount})`,
        bodyEn: `The offer of ${formattedAmount} was withdrawn.`,
        bodyMl: `${formattedAmount} ഓഫർ പിൻവലിച്ചു.`,
        conversationId: result.offer.conversationId,
        offerId: result.offer.id,
        listingId: result.offer.listingId,
        amountInr: result.offer.amountInr,
        status: 'WITHDRAWN',
      });

      return {
        offer: mapSnapshotToDto(result.offer, { createdAt: now }),
      };
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }
}
