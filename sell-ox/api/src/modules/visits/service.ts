import {
  type CancelVisitRequest,
  type CompleteVisitRequest,
  type ConfirmVisitRequest,
  type Language,
  MIN_VISIT_LEAD_MINUTES,
  type ProposeVisitRequest,
  type RescheduleVisitRequest,
  type SafeMeetSpotDto,
  SafeMeetSpotTypeSchema,
  type SafeMeetSpotsQuery,
  type SafeMeetSpotsResponse,
  type VisitCustomLocationDto,
  type VisitDto,
  VisitDtoSchema,
} from '@sellox/contracts';
import {
  Prisma,
  type ConversationStatus,
  type DealStage,
  type ListingStatus,
  type LocationPrecision,
  type PrismaClient,
  type VisitStatus,
} from '@sellox/db';
import {
  DomainError,
  type GeoPoint,
  type MachineContext,
  type SafeMeetSpotContext,
  type VisitConversationContext,
  type VisitListingContext,
  type VisitRepository,
  VisitService,
  type VisitSnapshot,
  type VisitTx,
} from '@sellox/domain';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { Broadcaster } from '../../realtime/broadcaster.js';
import { dispatchNotification } from '../notifications/dispatcher.js';

export interface VisitsApiServiceDeps {
  readonly prisma: PrismaClient;
  readonly visitService?: VisitService;
  readonly queues?: QueueRegistry;
  readonly broadcaster?: Broadcaster;
  readonly now?: () => Date;
}

function formatVisitTime(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(date);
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

function serializeCustomLocation(
  customLocation: VisitCustomLocationDto | null,
): string | null {
  if (!customLocation) {
    return null;
  }
  return JSON.stringify({
    label: customLocation.label,
    point: {
      lat: customLocation.point.lat,
      lng: customLocation.point.lng,
    },
  });
}

function deserializeCustomLocation(
  rawCustomPlace: string | null,
  fallbackPublicPoint?: GeoPoint,
): VisitCustomLocationDto | null {
  if (!rawCustomPlace || rawCustomPlace.trim().length === 0) {
    return null;
  }
  const trimmed = rawCustomPlace.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        label?: unknown;
        point?: { lat?: unknown; lng?: unknown };
      };
      if (
        typeof parsed.label === 'string' &&
        parsed.label.trim().length > 0 &&
        typeof parsed.point?.lat === 'number' &&
        Number.isFinite(parsed.point.lat) &&
        typeof parsed.point?.lng === 'number' &&
        Number.isFinite(parsed.point.lng)
      ) {
        return {
          label: parsed.label.trim(),
          point: {
            lat: parsed.point.lat,
            lng: parsed.point.lng,
          },
        };
      }
    } catch {
      // Fallback to plain-text label
    }
  }
  return {
    label: trimmed.slice(0, 160),
    point: fallbackPublicPoint ?? { lat: 8.5581, lng: 76.8816 },
  };
}

function buildActiveUserContext(
  userId: string,
  role: string,
  now: Date,
): MachineContext {
  const effectiveRole =
    role === 'ADMIN' || role === 'MODERATOR' ? role : 'USER';
  return {
    now,
    actorId: userId,
    actorRole: effectiveRole,
    actorStatus: 'ACTIVE',
    actorKind: effectiveRole,
    actor: {
      kind: effectiveRole,
      userId,
      role: effectiveRole,
      userStatus: 'ACTIVE',
      phoneVerified: true,
      isPro: false,
    },
  };
}

/**
 * Prisma-backed transactional `VisitRepository` implementing `@sellox/domain`'s `VisitService` port.
 *
 * Security & Privacy Invariant (`10 §8.3`, `10 §19.3`):
 * `exactLocationRevealed` is persisted and projected as `true` ONLY when `status === 'CONFIRMED'`.
 */
export function createPrismaVisitRepository(prisma: PrismaClient): VisitRepository {
  return {
    runInTransaction<T>(fn: (tx: VisitTx) => Promise<T>): Promise<T> {
      return prisma.$transaction(async (ptx) => {
        const repoTx: VisitTx = {
          async findConversationForUpdate(
            conversationId: string,
          ): Promise<VisitConversationContext | null> {
            const rows = await ptx.$queryRaw<
              Array<{
                id: string;
                listing_id: string;
                buyer_id: string;
                seller_id: string;
                status: ConversationStatus;
                deal_stage: DealStage;
              }>
            >(Prisma.sql`
              SELECT id, listing_id, buyer_id, seller_id, status, deal_stage
              FROM public.conversations
              WHERE id = ${conversationId}::uuid
              FOR UPDATE
            `);
            const row = rows[0];
            if (!row) {
              return null;
            }
            return {
              id: row.id,
              listingId: row.listing_id,
              buyerId: row.buyer_id,
              sellerId: row.seller_id,
              status: row.status,
              dealStage: row.deal_stage,
            };
          },

          async findListingById(
            listingId: string,
          ): Promise<VisitListingContext | null> {
            const rows = await ptx.$queryRaw<
              Array<{
                id: string;
                seller_id: string;
                status: ListingStatus;
                location_precision: LocationPrecision;
                exact_lat: number;
                exact_lng: number;
              }>
            >(Prisma.sql`
              SELECT
                id,
                seller_id,
                status,
                location_precision,
                ST_Y(location::geometry)::double precision AS exact_lat,
                ST_X(location::geometry)::double precision AS exact_lng
              FROM public.listings
              WHERE id = ${listingId}::uuid
                AND deleted_at IS NULL
              LIMIT 1
            `);
            const row = rows[0];
            if (!row) {
              return null;
            }
            return {
              id: row.id,
              sellerId: row.seller_id,
              status: row.status,
              locationPrecision: row.location_precision,
              exactLocation: {
                lat: row.exact_lat,
                lng: row.exact_lng,
              },
            };
          },

          async findSafeMeetSpotById(
            spotId: string,
          ): Promise<SafeMeetSpotContext | null> {
            const spot = await ptx.safeMeetSpot.findUnique({
              where: { id: spotId },
              select: {
                id: true,
                enabled: true,
                lat: true,
                lng: true,
              },
            });
            if (!spot) {
              return null;
            }
            return {
              id: spot.id,
              enabled: spot.enabled,
              point: {
                lat: spot.lat,
                lng: spot.lng,
              },
            };
          },

          async findOpenVisitForConversation(
            conversationId: string,
          ): Promise<VisitSnapshot | null> {
            const rows = await ptx.$queryRaw<
              Array<{
                id: string;
                conversation_id: string;
                proposer_id: string;
                safe_meet_spot_id: string | null;
                custom_place: string | null;
                scheduled_at: Date;
                status: VisitStatus;
                notes: string | null;
                exact_location_revealed: boolean;
                confirmed_at: Date | null;
                completed_at: Date | null;
                cancelled_at: Date | null;
                version: number;
                created_at: Date;
                updated_at: Date;
                listing_id: string;
                buyer_id: string;
                seller_id: string;
                public_lat: number;
                public_lng: number;
                exact_lat: number;
                exact_lng: number;
              }>
            >(Prisma.sql`
              SELECT
                v.id,
                v.conversation_id,
                v.proposer_id,
                v.safe_meet_spot_id,
                v.custom_place,
                v.scheduled_at,
                v.status,
                v.notes,
                v.exact_location_revealed,
                v.confirmed_at,
                v.completed_at,
                v.cancelled_at,
                v.version,
                v.created_at,
                v.updated_at,
                c.listing_id,
                c.buyer_id,
                c.seller_id,
                l.public_lat,
                l.public_lng,
                ST_Y(l.location::geometry)::double precision AS exact_lat,
                ST_X(l.location::geometry)::double precision AS exact_lng
              FROM public.visits v
              JOIN public.conversations c ON c.id = v.conversation_id
              JOIN public.listings l ON l.id = c.listing_id
              WHERE v.conversation_id = ${conversationId}::uuid
                AND v.status IN ('PROPOSED'::"VisitStatus", 'CONFIRMED'::"VisitStatus", 'RESCHEDULED'::"VisitStatus")
              ORDER BY v.created_at DESC
              LIMIT 1
            `);
            const row = rows[0];
            if (!row) {
              return null;
            }
            const isConfirmedAndRevealed =
              row.status === 'CONFIRMED' && row.exact_location_revealed;
            const exactListingPoint = { lat: row.exact_lat, lng: row.exact_lng };
            return {
              id: row.id,
              conversationId: row.conversation_id,
              listingId: row.listing_id,
              buyerId: row.buyer_id,
              sellerId: row.seller_id,
              proposerId: row.proposer_id,
              safeMeetSpotId: row.safe_meet_spot_id,
              customLocation: deserializeCustomLocation(row.custom_place, {
                lat: row.public_lat,
                lng: row.public_lng,
              }),
              exactListingPoint,
              scheduledAt: row.scheduled_at,
              status: row.status,
              notes: row.notes,
              cancelReason: null,
              exactLocationRevealed: isConfirmedAndRevealed,
              revealedPoint: isConfirmedAndRevealed ? exactListingPoint : null,
              confirmedAt: row.confirmed_at,
              completedAt: row.completed_at,
              cancelledAt: row.cancelled_at,
              createdAt: row.created_at,
              updatedAt: row.updated_at,
              version: row.version,
            };
          },

          async findVisitForUpdate(visitId: string): Promise<VisitSnapshot | null> {
            const rows = await ptx.$queryRaw<
              Array<{
                id: string;
                conversation_id: string;
                proposer_id: string;
                safe_meet_spot_id: string | null;
                custom_place: string | null;
                scheduled_at: Date;
                status: VisitStatus;
                notes: string | null;
                exact_location_revealed: boolean;
                confirmed_at: Date | null;
                completed_at: Date | null;
                cancelled_at: Date | null;
                version: number;
                created_at: Date;
                updated_at: Date;
              }>
            >(Prisma.sql`
              SELECT
                id,
                conversation_id,
                proposer_id,
                safe_meet_spot_id,
                custom_place,
                scheduled_at,
                status,
                notes,
                exact_location_revealed,
                confirmed_at,
                completed_at,
                cancelled_at,
                version,
                created_at,
                updated_at
              FROM public.visits
              WHERE id = ${visitId}::uuid
              FOR UPDATE
            `);
            const vRow = rows[0];
            if (!vRow) {
              return null;
            }

            const convRows = await ptx.$queryRaw<
              Array<{
                listing_id: string;
                buyer_id: string;
                seller_id: string;
                public_lat: number;
                public_lng: number;
                exact_lat: number;
                exact_lng: number;
              }>
            >(Prisma.sql`
              SELECT
                c.listing_id,
                c.buyer_id,
                c.seller_id,
                l.public_lat,
                l.public_lng,
                ST_Y(l.location::geometry)::double precision AS exact_lat,
                ST_X(l.location::geometry)::double precision AS exact_lng
              FROM public.conversations c
              JOIN public.listings l ON l.id = c.listing_id
              WHERE c.id = ${vRow.conversation_id}::uuid
              LIMIT 1
            `);
            const cRow = convRows[0];
            if (!cRow) {
              return null;
            }

            const isConfirmedAndRevealed =
              vRow.status === 'CONFIRMED' && vRow.exact_location_revealed;
            const exactListingPoint = {
              lat: cRow.exact_lat,
              lng: cRow.exact_lng,
            };

            return {
              id: vRow.id,
              conversationId: vRow.conversation_id,
              listingId: cRow.listing_id,
              buyerId: cRow.buyer_id,
              sellerId: cRow.seller_id,
              proposerId: vRow.proposer_id,
              safeMeetSpotId: vRow.safe_meet_spot_id,
              customLocation: deserializeCustomLocation(vRow.custom_place, {
                lat: cRow.public_lat,
                lng: cRow.public_lng,
              }),
              exactListingPoint,
              scheduledAt: vRow.scheduled_at,
              status: vRow.status,
              notes: vRow.notes,
              cancelReason: null,
              exactLocationRevealed: isConfirmedAndRevealed,
              revealedPoint: isConfirmedAndRevealed ? exactListingPoint : null,
              confirmedAt: vRow.confirmed_at,
              completedAt: vRow.completed_at,
              cancelledAt: vRow.cancelled_at,
              createdAt: vRow.created_at,
              updatedAt: vRow.updated_at,
              version: vRow.version,
            };
          },

          async createVisit(snapshot: VisitSnapshot): Promise<VisitSnapshot> {
            const created = await ptx.visit.create({
              data: {
                id: snapshot.id,
                conversationId: snapshot.conversationId,
                proposerId: snapshot.proposerId,
                safeMeetSpotId: snapshot.safeMeetSpotId,
                customPlace: serializeCustomLocation(snapshot.customLocation),
                scheduledAt: snapshot.scheduledAt,
                status: 'PROPOSED',
                notes: snapshot.notes,
                exactLocationRevealed: false,
                confirmedAt: null,
                completedAt: null,
                cancelledAt: null,
                version: snapshot.version,
                createdAt: snapshot.createdAt,
                updatedAt: snapshot.updatedAt,
              },
            });
            return {
              ...snapshot,
              id: created.id,
              status: 'PROPOSED',
              exactLocationRevealed: false,
              revealedPoint: null,
              version: created.version,
            };
          },

          async updateVisitWithCas(
            visitId: string,
            expectedVersion: number,
            next: VisitSnapshot,
          ): Promise<VisitSnapshot | null> {
            const safeRevealed =
              next.status === 'CONFIRMED' && Boolean(next.exactLocationRevealed);

            const res = await ptx.visit.updateMany({
              where: {
                id: visitId,
                version: expectedVersion,
              },
              data: {
                proposerId: next.proposerId,
                safeMeetSpotId: next.safeMeetSpotId,
                customPlace: serializeCustomLocation(next.customLocation),
                scheduledAt: next.scheduledAt,
                status: next.status,
                notes: next.notes,
                exactLocationRevealed: safeRevealed,
                confirmedAt: next.confirmedAt,
                completedAt: next.completedAt,
                cancelledAt: next.cancelledAt,
                updatedAt: next.updatedAt,
                version: { increment: 1 },
              },
            });

            if (res.count === 0) {
              return null;
            }

            return {
              ...next,
              exactLocationRevealed: safeRevealed,
              revealedPoint: safeRevealed ? next.revealedPoint : null,
              version: expectedVersion + 1,
            };
          },

          async updateConversationVisitState(input): Promise<void> {
            await ptx.conversation.update({
              where: { id: input.conversationId },
              data: {
                ...(input.dealStage !== undefined
                  ? { dealStage: input.dealStage }
                  : {}),
                ...(input.exactLocationRevealedToBuyer !== undefined
                  ? {
                      exactLocationRevealedToBuyer:
                        input.exactLocationRevealedToBuyer,
                    }
                  : {}),
                updatedAt: input.now,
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

interface RawSafeSpotRow {
  readonly id: string;
  readonly locality_id: string | null;
  readonly name_en: string;
  readonly name_ml: string;
  readonly spot_type: string;
  readonly address: string;
  readonly lat: number;
  readonly lng: number;
  readonly has_cctv: boolean;
  readonly is_24_hours: boolean;
  readonly enabled: boolean;
  readonly distance_m: number;
}

export class VisitsApiService {
  private readonly prisma: PrismaClient;
  private readonly visitService: VisitService;
  private readonly queues?: QueueRegistry;
  private readonly broadcaster?: Broadcaster;
  private readonly getNow: () => Date;

  constructor(deps: VisitsApiServiceDeps) {
    this.prisma = deps.prisma;
    this.visitService =
      deps.visitService ??
      new VisitService({ repo: createPrismaVisitRepository(deps.prisma) });
    if (deps.queues !== undefined) {
      this.queues = deps.queues;
    }
    if (deps.broadcaster !== undefined) {
      this.broadcaster = deps.broadcaster;
    }
    this.getNow = deps.now ?? (() => new Date());
  }

  private async notifyVisit(input: {
    readonly visit: VisitSnapshot;
    readonly actorId: string;
    readonly type: 'VISIT_REQUESTED' | 'VISIT_UPDATED';
    readonly titleEn: string;
    readonly titleMl: string;
    readonly bodyEn: string;
    readonly bodyMl: string;
  }): Promise<void> {
    const recipientId =
      input.actorId === input.visit.buyerId
        ? input.visit.sellerId
        : input.visit.buyerId;
    try {
      await dispatchNotification(
        {
          prisma: this.prisma,
          ...(this.broadcaster !== undefined ? { broadcaster: this.broadcaster } : {}),
          ...(this.queues !== undefined ? { queues: this.queues } : {}),
        },
        {
          userId: recipientId,
          type: input.type,
          titleEn: input.titleEn,
          titleMl: input.titleMl,
          bodyEn: input.bodyEn,
          bodyMl: input.bodyMl,
          deepLink: `sellox://deals/${input.visit.conversationId}`,
          entityType: 'conversation',
          entityId: input.visit.conversationId,
          data: {
            visitId: input.visit.id,
            listingId: input.visit.listingId,
            conversationId: input.visit.conversationId,
            status: input.visit.status,
            scheduledAt: input.visit.scheduledAt.toISOString(),
          },
        },
      );
    } catch {
      // Non-fatal notification dispatch failure
    }
  }

  private async hydrateVisitDto(
    snapshot: VisitSnapshot,
    dealStage?: DealStage,
  ): Promise<VisitDto> {
    let safeMeetSpotSummary: VisitDto['safeMeetSpot'] = null;
    if (snapshot.safeMeetSpotId) {
      const spot = await this.prisma.safeMeetSpot.findUnique({
        where: { id: snapshot.safeMeetSpotId },
        select: {
          id: true,
          nameEn: true,
          nameMl: true,
          spotType: true,
          address: true,
          lat: true,
          lng: true,
          is24Hours: true,
        },
      });
      if (spot) {
        safeMeetSpotSummary = {
          id: spot.id,
          name: spot.nameEn,
          names: { en: spot.nameEn, ml: spot.nameMl },
          category: spot.spotType,
          address: spot.address,
          point: { lat: spot.lat, lng: spot.lng },
          hoursNote: spot.is24Hours ? 'Open 24 hours' : null,
        };
      }
    }

    let effectiveDealStage = dealStage;
    if (!effectiveDealStage) {
      const conv = await this.prisma.conversation.findUnique({
        where: { id: snapshot.conversationId },
        select: { dealStage: true },
      });
      effectiveDealStage = conv?.dealStage;
    }

    // STRICT PRIVACY INVARIANT (`10 §8.3`, `10 §19.3`):
    // `exactLocationRevealed` can ONLY be `true` when `status === 'CONFIRMED'`.
    const isConfirmedAndRevealed =
      snapshot.status === 'CONFIRMED' && Boolean(snapshot.exactLocationRevealed);
    const revealedPoint =
      isConfirmedAndRevealed && snapshot.revealedPoint
        ? {
            lat: snapshot.revealedPoint.lat,
            lng: snapshot.revealedPoint.lng,
          }
        : null;

    return VisitDtoSchema.parse({
      id: snapshot.id,
      conversationId: snapshot.conversationId,
      proposedById: snapshot.proposerId,
      scheduledAt: snapshot.scheduledAt.toISOString(),
      status: snapshot.status,
      safeMeetSpot: safeMeetSpotSummary,
      customLocation: snapshot.customLocation,
      notes: snapshot.notes,
      exactLocationRevealed: isConfirmedAndRevealed,
      revealedPoint,
      confirmedAt: snapshot.confirmedAt
        ? snapshot.confirmedAt.toISOString()
        : null,
      completedAt: snapshot.completedAt
        ? snapshot.completedAt.toISOString()
        : null,
      cancelledAt: snapshot.cancelledAt
        ? snapshot.cancelledAt.toISOString()
        : null,
      ...(effectiveDealStage !== undefined
        ? { dealStage: effectiveDealStage }
        : {}),
      version: snapshot.version,
      createdAt: snapshot.createdAt.toISOString(),
      updatedAt: snapshot.updatedAt.toISOString(),
    });
  }

  public async proposeVisit(
    conversationId: string,
    userId: string,
    role: string,
    body: ProposeVisitRequest,
  ): Promise<VisitDto> {
    const now = this.getNow();
    try {
      const result = await this.visitService.proposeVisit(
        {
          conversationId,
          proposerId: userId,
          scheduledAt: new Date(body.scheduledAt),
          safeMeetSpotId: body.safeMeetSpotId ?? null,
          customLocation: body.customLocation ?? null,
          notes: body.notes ?? null,
          minLeadMinutes: MIN_VISIT_LEAD_MINUTES,
        },
        buildActiveUserContext(userId, role, now),
      );

      const scheduledLabel = formatVisitTime(result.visit.scheduledAt);
      await this.notifyVisit({
        visit: result.visit,
        actorId: userId,
        type: 'VISIT_REQUESTED',
        titleEn: 'New visit requested',
        titleMl: 'പുതിയ സന്ദർശന അഭ്യർത്ഥന',
        bodyEn: `A visit has been proposed for ${scheduledLabel}.`,
        bodyMl: `${scheduledLabel} സമയത്ത് സന്ദർശനം നിർദ്ദേശിച്ചു.`,
      });

      return this.hydrateVisitDto(result.visit);
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  public async listConversationVisits(
    conversationId: string,
    viewerId: string,
  ): Promise<VisitDto[]> {
    const conv = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: {
        id: true,
        listingId: true,
        buyerId: true,
        sellerId: true,
        dealStage: true,
        exactLocationRevealedToBuyer: true,
      },
    });
    if (!conv) {
      throw new ApiHttpError('NOT_FOUND', `Conversation "${conversationId}" not found`);
    }
    if (conv.buyerId !== viewerId && conv.sellerId !== viewerId) {
      throw new ApiHttpError(
        'FORBIDDEN',
        'Only conversation participants can view scheduled visits',
      );
    }

    const rows = await this.prisma.$queryRaw<
      Array<{
        id: string;
        conversation_id: string;
        proposer_id: string;
        safe_meet_spot_id: string | null;
        custom_place: string | null;
        scheduled_at: Date;
        status: VisitStatus;
        notes: string | null;
        exact_location_revealed: boolean;
        confirmed_at: Date | null;
        completed_at: Date | null;
        cancelled_at: Date | null;
        version: number;
        created_at: Date;
        updated_at: Date;
        public_lat: number;
        public_lng: number;
        revealed_lat: number | null;
        revealed_lng: number | null;
      }>
    >(Prisma.sql`
      SELECT
        v.id,
        v.conversation_id,
        v.proposer_id,
        v.safe_meet_spot_id,
        v.custom_place,
        v.scheduled_at,
        v.status,
        v.notes,
        v.exact_location_revealed,
        v.confirmed_at,
        v.completed_at,
        v.cancelled_at,
        v.version,
        v.created_at,
        v.updated_at,
        l.public_lat,
        l.public_lng,
        CASE
          WHEN v.status = 'CONFIRMED'::"VisitStatus" AND v.exact_location_revealed = true
          THEN ST_Y(l.location::geometry)::double precision
          ELSE NULL
        END AS revealed_lat,
        CASE
          WHEN v.status = 'CONFIRMED'::"VisitStatus" AND v.exact_location_revealed = true
          THEN ST_X(l.location::geometry)::double precision
          ELSE NULL
        END AS revealed_lng
      FROM public.visits v
      JOIN public.conversations c ON c.id = v.conversation_id
      JOIN public.listings l ON l.id = c.listing_id
      WHERE v.conversation_id = ${conversationId}::uuid
      ORDER BY v.scheduled_at DESC, v.created_at DESC
    `);

    const dtos: VisitDto[] = [];
    for (const row of rows) {
      const isConfirmedAndRevealed =
        row.status === 'CONFIRMED' &&
        row.exact_location_revealed &&
        row.revealed_lat !== null &&
        row.revealed_lng !== null;

      const snapshot: VisitSnapshot = {
        id: row.id,
        conversationId: row.conversation_id,
        listingId: conv.listingId,
        buyerId: conv.buyerId,
        sellerId: conv.sellerId,
        proposerId: row.proposer_id,
        safeMeetSpotId: row.safe_meet_spot_id,
        customLocation: deserializeCustomLocation(row.custom_place, {
          lat: row.public_lat,
          lng: row.public_lng,
        }),
        exactListingPoint: null,
        scheduledAt: row.scheduled_at,
        status: row.status,
        notes: row.notes,
        cancelReason: null,
        exactLocationRevealed: isConfirmedAndRevealed,
        revealedPoint: isConfirmedAndRevealed
          ? { lat: row.revealed_lat!, lng: row.revealed_lng! }
          : null,
        confirmedAt: row.confirmed_at,
        completedAt: row.completed_at,
        cancelledAt: row.cancelled_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        version: row.version,
      };
      dtos.push(await this.hydrateVisitDto(snapshot, conv.dealStage));
    }

    return dtos;
  }

  public async confirmVisit(
    visitId: string,
    userId: string,
    role: string,
    body: ConfirmVisitRequest = {},
    explicitRevealFlag?: boolean,
  ): Promise<VisitDto> {
    const now = this.getNow();
    const revealExactLocation =
      explicitRevealFlag !== undefined
        ? explicitRevealFlag
        : (body.revealExactLocation ?? true);

    try {
      const result = await this.visitService.confirmVisit(
        {
          visitId,
          ...(body.note !== undefined ? { note: body.note } : {}),
          revealExactLocation,
          ...(body.expectedVersion !== undefined
            ? { expectedVersion: body.expectedVersion }
            : {}),
        },
        buildActiveUserContext(userId, role, now),
      );

      const scheduledLabel = formatVisitTime(result.visit.scheduledAt);
      await this.notifyVisit({
        visit: result.visit,
        actorId: userId,
        type: 'VISIT_UPDATED',
        titleEn: 'Visit confirmed',
        titleMl: 'സന്ദർശനം സ്ഥിരീകരിച്ചു',
        bodyEn: `Your visit for ${scheduledLabel} has been confirmed.`,
        bodyMl: `${scheduledLabel} സമയത്തെ സന്ദർശനം സ്ഥിരീകരിച്ചു.`,
      });

      return this.hydrateVisitDto(result.visit, 'VISIT_SCHEDULED');
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  public async rescheduleVisit(
    visitId: string,
    userId: string,
    role: string,
    body: RescheduleVisitRequest,
  ): Promise<VisitDto> {
    const now = this.getNow();
    try {
      const result = await this.visitService.rescheduleVisit(
        {
          visitId,
          scheduledAt: new Date(body.scheduledAt),
          ...(body.safeMeetSpotId !== undefined
            ? { safeMeetSpotId: body.safeMeetSpotId }
            : {}),
          ...(body.customLocation !== undefined
            ? { customLocation: body.customLocation }
            : {}),
          ...(body.notes !== undefined ? { notes: body.notes } : {}),
          minLeadMinutes: MIN_VISIT_LEAD_MINUTES,
          ...(body.expectedVersion !== undefined
            ? { expectedVersion: body.expectedVersion }
            : {}),
        },
        buildActiveUserContext(userId, role, now),
      );

      const scheduledLabel = formatVisitTime(result.visit.scheduledAt);
      await this.notifyVisit({
        visit: result.visit,
        actorId: userId,
        type: 'VISIT_UPDATED',
        titleEn: 'Visit rescheduled',
        titleMl: 'സന്ദർശന സമയം മാറ്റി',
        bodyEn: `The visit has been rescheduled to ${scheduledLabel}.`,
        bodyMl: `സന്ദർശനം ${scheduledLabel} സമയത്തേക്ക് മാറ്റി.`,
      });

      return this.hydrateVisitDto(result.visit);
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  public async cancelVisit(
    visitId: string,
    userId: string,
    role: string,
    body: CancelVisitRequest = {},
  ): Promise<VisitDto> {
    const now = this.getNow();
    try {
      const result = await this.visitService.cancelVisit(
        {
          visitId,
          ...(body.reason !== undefined ? { reason: body.reason } : {}),
          ...(body.expectedVersion !== undefined
            ? { expectedVersion: body.expectedVersion }
            : {}),
        },
        buildActiveUserContext(userId, role, now),
      );

      await this.notifyVisit({
        visit: result.visit,
        actorId: userId,
        type: 'VISIT_UPDATED',
        titleEn: 'Visit cancelled',
        titleMl: 'സന്ദർശനം റദ്ദാക്കി',
        bodyEn: 'The scheduled visit has been cancelled.',
        bodyMl: 'നിശ്ചയിച്ച സന്ദർശനം റദ്ദാക്കി.',
      });

      return this.hydrateVisitDto(result.visit);
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  public async completeVisit(
    visitId: string,
    userId: string,
    role: string,
    body: CompleteVisitRequest,
  ): Promise<VisitDto> {
    const now = this.getNow();
    try {
      const result = await this.visitService.completeVisit(
        {
          visitId,
          outcome: body.outcome,
          ...(body.notes !== undefined ? { notes: body.notes } : {}),
          ...(body.expectedVersion !== undefined
            ? { expectedVersion: body.expectedVersion }
            : {}),
        },
        buildActiveUserContext(userId, role, now),
      );

      const isNoShow = body.outcome === 'NO_SHOW';
      await this.notifyVisit({
        visit: result.visit,
        actorId: userId,
        type: 'VISIT_UPDATED',
        titleEn: isNoShow ? 'Visit marked as no-show' : 'Visit completed',
        titleMl: isNoShow
          ? 'സന്ദർശനം ഹാജരായില്ല എന്ന് രേഖപ്പെടുത്തി'
          : 'സന്ദർശനം പൂർത്തിയായി',
        bodyEn: isNoShow
          ? 'The scheduled visit was marked as no-show.'
          : 'The scheduled visit has been marked as completed.',
        bodyMl: isNoShow
          ? 'നിശ്ചയിച്ച സന്ദർശനം ഹാജരായില്ല എന്ന് രേഖപ്പെടുത്തി.'
          : 'നിശ്ചയിച്ച സന്ദർശനം പൂർത്തിയായതായി രേഖപ്പെടുത്തി.',
      });

      return this.hydrateVisitDto(
        result.visit,
        body.outcome === 'COMPLETED' ? 'COMPLETED' : undefined,
      );
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  public async listSafeMeetSpots(
    query: SafeMeetSpotsQuery,
    locale: Language = 'en',
  ): Promise<SafeMeetSpotsResponse> {
    const radiusMeters = Math.round(query.radiusKm * 1000);
    const refPt = Prisma.sql`ST_SetSRID(ST_MakePoint(${query.lng}::double precision, ${query.lat}::double precision), 4326)::geography`;
    const spotTypeSql = query.spotType
      ? Prisma.sql`AND s.spot_type = ${query.spotType}`
      : Prisma.empty;
    const localitySql = query.localityId
      ? Prisma.sql`AND s.locality_id = ${query.localityId}::uuid`
      : Prisma.empty;

    const rows = await this.prisma.$queryRaw<RawSafeSpotRow[]>(Prisma.sql`
      SELECT
        s.id,
        s.locality_id,
        s.name_en,
        s.name_ml,
        s.spot_type,
        s.address,
        s.lat,
        s.lng,
        s.has_cctv,
        s.is_24_hours,
        s.enabled,
        ROUND(ST_Distance(s.location, ${refPt}))::int AS distance_m
      FROM public.safe_meet_spots s
      WHERE s.enabled = true
        AND ST_DWithin(s.location, ${refPt}, ${radiusMeters}::double precision)
        ${spotTypeSql}
        ${localitySql}
      ORDER BY distance_m ASC, s.is_24_hours DESC, s.name_en ASC
      LIMIT ${query.limit}::int
    `);

    const items: SafeMeetSpotDto[] = rows.map((row) => {
      const parsedType = SafeMeetSpotTypeSchema.safeParse(row.spot_type);
      return {
        id: row.id,
        localityId: row.locality_id,
        name: locale === 'ml' ? row.name_ml : row.name_en,
        names: {
          en: row.name_en,
          ml: row.name_ml,
        },
        spotType: parsedType.success ? parsedType.data : 'PUBLIC_LANDMARK',
        address: row.address,
        point: {
          lat: Number(row.lat),
          lng: Number(row.lng),
        },
        distanceMeters: Math.max(0, Number(row.distance_m)),
        hasCctv: Boolean(row.has_cctv),
        is24Hours: Boolean(row.is_24_hours),
        hoursNote: row.is_24_hours ? 'Open 24 hours' : null,
        enabled: Boolean(row.enabled),
      };
    });

    return { items };
  }
}

