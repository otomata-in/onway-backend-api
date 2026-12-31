import type {
  AdminMetricsDto,
  ListingModerationAction,
  ModerationQueueFilterKind,
  ModerationQueueItemDto,
  UserModerationAction,
  UserRole,
  VerificationType,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import {
  DomainError,
  type MachineContext,
  type ModerationService,
} from '@sellox/domain';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { RedisLike } from '../../plugins/redis.js';
import type { Broadcaster } from '../../realtime/broadcaster.js';
import { patRedisCacheKey } from '../ai-connect/service.js';
import { dispatchNotification } from '../notifications/dispatcher.js';
import { t } from '../../i18n/index.js';

const MS_PER_DAY = 86_400_000;

export interface AdminServiceDeps {
  readonly prisma: PrismaClient;
  readonly moderationService: ModerationService;
  readonly redis: RedisLike;
  readonly broadcaster?: Pick<Broadcaster, 'notificationNew'> | null | undefined;
  readonly queues?: QueueRegistry | null | undefined;
  readonly logger?: { warn: (obj: unknown, msg?: string) => void } | null | undefined;
  readonly now?: () => Date;
}

function mapDomainErrorToHttp(err: unknown): never {
  if (err instanceof ApiHttpError) {
    throw err;
  }
  if (err instanceof DomainError) {
    throw new ApiHttpError(err.code, err.message, { cause: err });
  }
  throw err;
}

function buildModeratorVerifications(user: {
  phoneVerified: boolean;
  emailVerified: boolean;
  govtIdVerified: boolean;
}): VerificationType[] {
  const out: VerificationType[] = [];
  if (user.phoneVerified) out.push('PHONE');
  if (user.emailVerified) out.push('EMAIL');
  if (user.govtIdVerified) out.push('GOVT_ID');
  return out;
}

export class AdminService {
  private readonly prisma: PrismaClient;
  private readonly moderationService: ModerationService;
  private readonly redis: RedisLike;
  private readonly broadcaster: Pick<Broadcaster, 'notificationNew'> | null | undefined;
  private readonly queues: QueueRegistry | null | undefined;
  private readonly logger: { warn: (obj: unknown, msg?: string) => void } | null | undefined;
  private readonly getNow: () => Date;

  constructor(deps: AdminServiceDeps) {
    this.prisma = deps.prisma;
    this.moderationService = deps.moderationService;
    this.redis = deps.redis;
    this.broadcaster = deps.broadcaster;
    this.queues = deps.queues;
    this.logger = deps.logger;
    this.getNow = deps.now ?? (() => new Date());
  }

  private get notificationDeps() {
    return {
      prisma: this.prisma,
      ...(this.broadcaster !== undefined ? { broadcaster: this.broadcaster } : {}),
      ...(this.queues !== undefined ? { queues: this.queues } : {}),
      ...(this.logger !== undefined ? { logger: this.logger } : {}),
    };
  }

  private buildContext(actor: { userId: string; role: UserRole }): MachineContext {
    return {
      now: this.getNow(),
      actorId: actor.userId,
      actorRole: actor.role,
      actorStatus: 'ACTIVE',
      actorKind: actor.role,
      actor: {
        kind: actor.role,
        userId: actor.userId,
        role: actor.role,
        userStatus: 'ACTIVE',
        phoneVerified: true,
        isPro: false,
      },
    };
  }

  public async getModerationQueue(input: {
    readonly kind: ModerationQueueFilterKind;
    readonly mode?: string;
    readonly limit: number;
    readonly cursor?: string;
  }): Promise<{
    data: ModerationQueueItemDto[];
    cursor: string | null;
    nextCursor: string | null;
    hasMore: boolean;
  }> {
    const modeFilter = input.mode && input.mode !== 'all' ? { modeKey: input.mode } : {};

    const kindFilter =
      input.kind === 'PENDING_REVIEW'
        ? { status: 'PENDING_REVIEW' as const }
        : input.kind === 'HIGH_RISK'
          ? { riskLevel: 'HIGH' as const }
          : input.kind === 'REPORTED'
            ? { reports: { some: { status: { in: ['OPEN' as const, 'IN_REVIEW' as const] } } } }
            : {
                OR: [
                  { status: 'PENDING_REVIEW' as const },
                  { riskLevel: 'HIGH' as const },
                  { reports: { some: { status: { in: ['OPEN' as const, 'IN_REVIEW' as const] } } } },
                ],
              };

    const listings = await this.prisma.listing.findMany({
      where: {
        deletedAt: null,
        ...modeFilter,
        ...kindFilter,
      },
      orderBy: [{ riskScore: 'desc' }, { createdAt: 'asc' }],
      take: input.limit + 1,
      include: {
        media: {
          orderBy: { sortOrder: 'asc' },
          take: 1,
        },
        seller: {
          select: {
            id: true,
            displayName: true,
            status: true,
            trustScore: true,
            phoneVerified: true,
            emailVerified: true,
            govtIdVerified: true,
            createdAt: true,
          },
        },
        riskSignals: {
          where: { resolvedAt: null },
          orderBy: { score: 'desc' },
          take: 10,
        },
        reports: {
          where: { status: { in: ['OPEN', 'IN_REVIEW'] } },
          orderBy: { createdAt: 'asc' },
          take: 10,
        },
      },
    });

    const hasMore = listings.length > input.limit;
    const pageRows = hasMore ? listings.slice(0, input.limit) : listings;
    const now = this.getNow();

    const sellerIds = [...new Set(pageRows.map((row) => row.seller.id))];
    const listingIds = pageRows.map((row) => row.id);

    const strikeCountBySellerId = new Map<string, number>();
    const verifiedReportCountByListingId = new Map<string, number>();
    const openAppealListingIds = new Set<string>();

    if (pageRows.length > 0) {
      const [activeStrikes, verifiedReports, openAppeals] = await Promise.all([
        typeof this.prisma.userStrike?.findMany === 'function'
          ? this.prisma.userStrike.findMany({
              where: {
                userId: { in: sellerIds },
                expiresAt: { gt: now },
              },
              select: { userId: true },
            })
          : Promise.resolve([]),
        typeof this.prisma.report?.findMany === 'function'
          ? this.prisma.report.findMany({
              where: {
                targetType: 'LISTING',
                targetId: { in: listingIds },
                status: { in: ['OPEN', 'IN_REVIEW'] },
                reporter: { phoneVerified: true },
              },
              select: { targetId: true },
            })
          : Promise.resolve([]),
        typeof this.prisma.moderationAppeal?.findMany === 'function'
          ? this.prisma.moderationAppeal.findMany({
              where: {
                status: { in: ['SUBMITTED', 'IN_REVIEW'] },
                moderationAction: {
                  targetType: 'LISTING',
                  targetId: { in: listingIds },
                },
              },
              select: {
                moderationAction: {
                  select: { targetId: true },
                },
              },
            })
          : Promise.resolve([]),
      ]);

      for (const strike of activeStrikes) {
        strikeCountBySellerId.set(
          strike.userId,
          (strikeCountBySellerId.get(strike.userId) ?? 0) + 1,
        );
      }

      for (const report of verifiedReports) {
        verifiedReportCountByListingId.set(
          report.targetId,
          (verifiedReportCountByListingId.get(report.targetId) ?? 0) + 1,
        );
      }

      for (const appeal of openAppeals) {
        if (appeal.moderationAction?.targetId) {
          openAppealListingIds.add(appeal.moderationAction.targetId);
        }
      }
    }

    const data: ModerationQueueItemDto[] = pageRows.map((row) => {
      const highestRiskScore = Math.max(
        row.riskScore,
        ...row.riskSignals.map((s) => s.score),
        0,
      );
      const openReportCount = row.reports.length;
      const priorityScore = highestRiskScore * 2 + openReportCount * 25;
      const queuedSince =
        row.reports[0]?.createdAt ?? row.riskSignals[0]?.createdAt ?? row.createdAt;

      return {
        listing: {
          id: row.id,
          publicCode: row.publicCode,
          modeKey: row.modeKey as ModerationQueueItemDto['listing']['modeKey'],
          categoryKey: row.categoryKey,
          listingType: row.listingType,
          status: row.status,
          title: row.title,
          priceInr: row.priceInr,
          localityName: row.localityName,
          district: row.district,
          publicLocation: {
            lat: row.publicLat,
            lng: row.publicLng,
          },
          thumbnailUrl: row.media[0]?.urlThumb ?? null,
          isPromoted: row.boostedUntil !== null && row.boostedUntil.getTime() > now.getTime(),
          publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
          createdAt: row.createdAt.toISOString(),
        },
        seller: {
          id: row.seller.id,
          displayName: row.seller.displayName,
          status: row.seller.status,
          trustScore: row.seller.trustScore,
          strikeCount60d: strikeCountBySellerId.get(row.seller.id) ?? 0,
          verifications: buildModeratorVerifications(row.seller),
          createdAt: row.seller.createdAt.toISOString(),
        },
        priorityScore,
        highestRiskScore: Math.min(100, highestRiskScore),
        riskLevel: row.riskLevel,
        openReportCount,
        verifiedReportCount: verifiedReportCountByListingId.get(row.id) ?? 0,
        hasOpenAppeal: openAppealListingIds.has(row.id),
        riskSignals: row.riskSignals.map((s) => ({
          id: s.id,
          signalType: s.signalType,
          riskLevel: s.riskLevel,
          score: s.score,
          details:
            typeof s.details === 'object' && s.details !== null && !Array.isArray(s.details)
              ? (s.details as Record<string, unknown>)
              : {},
          createdAt: s.createdAt.toISOString(),
        })),
        openReports: row.reports.map((r) => ({
          id: r.id,
          reporterId: r.reporterId,
          reason: r.reason,
          details: r.details,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
        })),
        queuedSince: queuedSince.toISOString(),
      };
    });

    const last = pageRows[pageRows.length - 1];
    const nextCursor = hasMore && last ? last.id : null;

    return {
      data,
      cursor: input.cursor ?? null,
      nextCursor,
      hasMore,
    };
  }

  public async moderateListing(input: {
    readonly actor: { userId: string; role: UserRole };
    readonly listingId: string;
    readonly action: ListingModerationAction;
    readonly reasonCode: string;
    readonly note?: string;
  }): Promise<{
    listingId: string;
    newStatus: 'ACTIVE' | 'REJECTED' | 'REMOVED';
    moderationActionId: string;
  }> {
    const listing = await this.prisma.listing.findUnique({
      where: { id: input.listingId },
      select: { id: true, sellerId: true, status: true, title: true },
    });
    if (!listing) {
      throw new ApiHttpError('NOT_FOUND', 'Listing not found');
    }

    const ctx = this.buildContext(input.actor);
    let result;
    try {
      result = await this.moderationService.applyModerationAction(
        {
          actionType: input.action,
          reasonCode: input.reasonCode,
          ...(input.note !== undefined ? { notes: input.note } : {}),
          targetType: 'LISTING',
          targetId: listing.id,
          targetListingId: listing.id,
          targetOwnerId: listing.sellerId,
        },
        ctx,
      );
    } catch (err) {
      mapDomainErrorToHttp(err);
    }

    const newStatus =
      input.action === 'APPROVE' || input.action === 'RESTORE'
        ? 'ACTIVE'
        : input.action === 'REJECT'
          ? 'REJECTED'
          : 'REMOVED';

    const listingTitle = listing.title || 'Your listing';
    if (newStatus === 'ACTIVE') {
      await dispatchNotification(this.notificationDeps, {
        userId: listing.sellerId,
        type: 'LISTING_APPROVED',
        titleEn: t('en', 'moderation.listing_approved.title', { listingTitle }),
        titleMl: t('ml', 'moderation.listing_approved.title', { listingTitle }),
        bodyEn: t('en', 'moderation.listing_approved.body', { listingTitle }),
        bodyMl: t('ml', 'moderation.listing_approved.body', { listingTitle }),
        deepLink: `sellox://listing/${listing.id}`,
        entityType: 'listing',
        entityId: listing.id,
        data: {
          listingId: listing.id,
          moderationActionId: result.action.id,
          action: input.action,
        },
        dedupKey: `listing_approved:${listing.id}:${result.action.id}`,
        templateVars: { listingTitle },
      });
    } else {
      const reasonText = input.note?.trim() || input.reasonCode;
      const isRejected = newStatus === 'REJECTED';
      const msgPrefix = isRejected
        ? 'moderation.listing_rejected'
        : 'moderation.listing_removed';
      await dispatchNotification(this.notificationDeps, {
        userId: listing.sellerId,
        type: 'LISTING_REJECTED',
        titleEn: t('en', `${msgPrefix}.title`, { listingTitle }),
        titleMl: t('ml', `${msgPrefix}.title`, { listingTitle }),
        bodyEn: t('en', `${msgPrefix}.body`, { listingTitle, reason: reasonText }),
        bodyMl: t('ml', `${msgPrefix}.body`, { listingTitle, reason: reasonText }),
        deepLink: 'sellox://me/listings',
        entityType: 'listing',
        entityId: listing.id,
        data: {
          listingId: listing.id,
          moderationActionId: result.action.id,
          action: input.action,
          reasonCode: input.reasonCode,
        },
        dedupKey: `listing_rejected:${listing.id}:${result.action.id}`,
        templateVars: { listingTitle, reason: reasonText },
      });
    }

    return {
      listingId: listing.id,
      newStatus,
      moderationActionId: result.action.id,
    };
  }

  public async suspendUser(input: {
    readonly actor: { userId: string; role: UserRole };
    readonly targetUserId: string;
    readonly action: UserModerationAction;
    readonly reason: string;
    readonly reasonCode?: string;
    readonly durationDays?: number | null;
  }): Promise<{
    userId: string;
    status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
    suspendedUntil: string | null;
    moderationActionId: string;
  }> {
    const target = await this.prisma.user.findUnique({
      where: { id: input.targetUserId },
      select: { id: true, role: true, status: true },
    });
    if (!target) {
      throw new ApiHttpError('NOT_FOUND', 'Target user not found');
    }

    // Only ADMIN can moderate another MODERATOR/ADMIN (`04 §2.14`)
    if (
      (target.role === 'MODERATOR' || target.role === 'ADMIN') &&
      input.actor.role !== 'ADMIN'
    ) {
      throw new ApiHttpError(
        'FORBIDDEN',
        'Only an ADMIN can moderate another MODERATOR or ADMIN account',
      );
    }

    const ctx = this.buildContext(input.actor);
    let result;
    try {
      result = await this.moderationService.applyModerationAction(
        {
          actionType: input.action,
          reasonCode: input.reasonCode ?? input.action,
          notes: input.reason,
          targetType: 'USER',
          targetId: target.id,
          targetUserId: target.id,
          targetOwnerId: target.id,
          targetUserRole: target.role,
          ...(input.durationDays !== undefined ? { durationDays: input.durationDays } : {}),
        },
        ctx,
      );
    } catch (err) {
      mapDomainErrorToHttp(err);
    }

    let nextStatus = target.status;
    let suspendedUntil: string | null = null;

    if (input.action === 'SUSPEND_USER') {
      nextStatus = 'SUSPENDED';
      if (input.durationDays) {
        suspendedUntil = new Date(
          ctx.now.getTime() + input.durationDays * MS_PER_DAY,
        ).toISOString();
      }

      // Revoke all refresh tokens & API tokens and move ACTIVE listings to REMOVED (`04 §2.14`)
      const activeTokens = await this.prisma.apiToken.findMany({
        where: { userId: target.id, revokedAt: null },
        select: { tokenHash: true },
      });

      await Promise.all([
        this.prisma.refreshToken.updateMany({
          where: { userId: target.id, revokedAt: null },
          data: { revokedAt: ctx.now, revokeReason: 'USER_SUSPENDED' },
        }),
        this.prisma.apiToken.updateMany({
          where: { userId: target.id, revokedAt: null },
          data: { revokedAt: ctx.now },
        }),
        this.prisma.listing.updateMany({
          where: { sellerId: target.id, status: 'ACTIVE', deletedAt: null },
          data: { status: 'REMOVED', updatedAt: ctx.now, version: { increment: 1 } },
        }),
      ]);

      if (activeTokens.length > 0) {
        await this.redis.del(...activeTokens.map((t) => patRedisCacheKey(t.tokenHash)));
      }
    } else if (input.action === 'UNSUSPEND_USER') {
      nextStatus = 'ACTIVE';
      suspendedUntil = null;
    }

    return {
      userId: target.id,
      status: nextStatus,
      suspendedUntil,
      moderationActionId: result.action.id,
    };
  }

  public async getMetrics(): Promise<AdminMetricsDto> {
    const since24h = new Date(this.getNow().getTime() - MS_PER_DAY);

    const [
      openReports,
      pendingReviewListings,
      highRiskListingsLast24h,
      newUsersLast24h,
      mcpCallsLast24h,
      activeListingsGrouped,
    ] = await Promise.all([
      this.prisma.report.count({
        where: { status: { in: ['OPEN', 'IN_REVIEW'] } },
      }),
      this.prisma.listing.count({
        where: { status: 'PENDING_REVIEW', deletedAt: null },
      }),
      this.prisma.listing.count({
        where: {
          riskLevel: 'HIGH',
          deletedAt: null,
          createdAt: { gte: since24h },
        },
      }),
      this.prisma.user.count({
        where: { createdAt: { gte: since24h } },
      }),
      this.prisma.mcpAuditLog.count({
        where: { createdAt: { gte: since24h } },
      }),
      this.prisma.listing.groupBy({
        by: ['modeKey'],
        where: { status: 'ACTIVE', deletedAt: null },
        _count: { _all: true },
      }),
    ]);

    const activeListingsByMode: Record<string, number> = {};
    for (const row of activeListingsGrouped) {
      activeListingsByMode[row.modeKey] = row._count._all;
    }

    return {
      openReports,
      pendingReviewListings,
      highRiskListingsLast24h,
      activeListingsByMode,
      newUsersLast24h,
      mcpCallsLast24h,
      medianModerationSlaMinutes: null,
    };
  }
}
