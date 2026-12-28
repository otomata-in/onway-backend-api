import {
  type I18nNotificationType,
  renderNotificationTemplate,
} from '@sellox/config/i18n';
import {
  type Prisma,
  type PrismaClient,
  matchSavedSearchesForListing,
  queryPhashDupes,
} from '@sellox/db';
import type { WorkerRedisClientLike } from '../lib/redis.js';
import type { AlertsDigestRepository, PendingDigestMatchRow } from '../processors/alertsDigest.js';
import type {
  AlertsMatchNotificationInput,
  AlertsMatchRepository,
} from '../processors/alertsMatch.js';
import type { DpdpPurgeDeps } from '../processors/dpdpPurge.js';
import type {
  ExpiringListingRow,
  ListingExpireRepository,
} from '../processors/listingExpire.js';
import type {
  ListingRiskScanRepository,
  RiskScanListingRecord,
  RiskSignalCreateInput,
} from '../processors/listingRiskScan.js';
import type {
  McpAuditDailyAggregateRow,
  McpAuditRollupRepository,
} from '../processors/mcpAuditRollup.js';
import {
  type PrismaMediaGcClientLike,
  createPrismaMediaGcRepository,
} from '../processors/mediaGc.js';
import {
  type PrismaMediaProcessClientLike,
  createPrismaMediaProcessRepository,
} from '../processors/mediaProcess.js';
import type {
  NotificationsPushRepository,
  PushRecipientDevice,
} from '../processors/notificationsPush.js';

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isPrismaUniqueConstraintError(err: unknown): boolean {
  return isPlainRecord(err) && err.code === 'P2002';
}

function readTemplateVars(dataJson: Record<string, unknown>): Record<string, string | number> {
  const raw = dataJson.templateVars;
  if (!isPlainRecord(raw)) {
    return {};
  }
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string' || typeof v === 'number') {
      out[k] = v;
    }
  }
  return out;
}

function renderBilingualFallback(
  type: I18nNotificationType,
  fallbackTitle: string,
  fallbackBody: string,
  vars: Record<string, string | number>,
): {
  readonly titleEn: string;
  readonly titleMl: string;
  readonly bodyEn: string;
  readonly bodyMl: string;
} {
  if (Object.keys(vars).length === 0) {
    return {
      titleEn: fallbackTitle,
      titleMl: fallbackTitle,
      bodyEn: fallbackBody,
      bodyMl: fallbackBody,
    };
  }
  try {
    const en = renderNotificationTemplate(type, 'en', vars);
    const ml = renderNotificationTemplate(type, 'ml', vars);
    return {
      titleEn: en.title || fallbackTitle,
      titleMl: ml.title || fallbackTitle,
      bodyEn: en.body || fallbackBody,
      bodyMl: ml.body || fallbackBody,
    };
  } catch {
    return {
      titleEn: fallbackTitle,
      titleMl: fallbackTitle,
      bodyEn: fallbackBody,
      bodyMl: fallbackBody,
    };
  }
}

export function createProductionAlertsMatchRepository(
  prisma: PrismaClient,
): AlertsMatchRepository {
  return {
    async getListingSnapshot(listingId) {
      const row = await prisma.listing.findUnique({
        where: { id: listingId },
        select: {
          id: true,
          sellerId: true,
          title: true,
          priceInr: true,
          localityName: true,
          status: true,
          deletedAt: true,
        },
      });
      if (!row || row.deletedAt !== null) {
        return null;
      }
      return {
        id: row.id,
        sellerId: row.sellerId,
        title: row.title,
        priceInr: row.priceInr,
        localityName: row.localityName,
        status: row.status,
      };
    },

    findMatchingSavedSearches({ listingId, matchReason }) {
      return matchSavedSearchesForListing(
        {
          listingId,
          matchReason,
          skipExistingMatches: true,
        },
        prisma,
      );
    },

    async isBlockedPair(userA, userB) {
      const found = await prisma.block.findFirst({
        where: {
          OR: [
            { blockerId: userA, blockedId: userB },
            { blockerId: userB, blockedId: userA },
          ],
        },
        select: { blockerId: true },
      });
      return found !== null;
    },

    async recordSavedSearchMatchIfNew({ savedSearchId, listingId, matchReason, matchedAt }) {
      try {
        await prisma.savedSearchMatch.create({
          data: {
            savedSearchId,
            listingId,
            matchReason,
            notifiedAt: null,
            createdAt: matchedAt,
          },
        });
        return true;
      } catch (err) {
        if (isPrismaUniqueConstraintError(err)) {
          return false;
        }
        throw err;
      }
    },

    async createNotification(input: AlertsMatchNotificationInput) {
      const vars = readTemplateVars(input.dataJson);
      const copy = renderBilingualFallback(input.type, input.title, input.body, vars);
      const savedSearchId =
        typeof input.dataJson.savedSearchId === 'string' ? input.dataJson.savedSearchId : null;
      const listingId =
        typeof input.dataJson.listingId === 'string' ? input.dataJson.listingId : null;

      const created = await prisma.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          titleEn: copy.titleEn,
          titleMl: copy.titleMl,
          bodyEn: copy.bodyEn,
          bodyMl: copy.bodyMl,
          deepLink: input.deepLink,
          dataJson: input.dataJson as Prisma.InputJsonValue,
        },
        select: { id: true },
      });

      if (savedSearchId && listingId) {
        const now = new Date();
        await Promise.allSettled([
          prisma.savedSearchMatch.updateMany({
            where: { savedSearchId, listingId },
            data: { notifiedAt: now },
          }),
          prisma.savedSearch.updateMany({
            where: { id: savedSearchId },
            data: { lastMatchedAt: now },
          }),
        ]);
      }

      return created;
    },
  };
}

function encodeCompositeMatchId(savedSearchId: string, listingId: string): string {
  return `${savedSearchId}:${listingId}`;
}

function decodeCompositeMatchId(
  matchId: string,
): { readonly savedSearchId: string; readonly listingId: string } | null {
  const sep = matchId.indexOf(':');
  if (sep <= 0 || sep >= matchId.length - 1) {
    return null;
  }
  return {
    savedSearchId: matchId.slice(0, sep),
    listingId: matchId.slice(sep + 1),
  };
}

export function createProductionAlertsDigestRepository(
  prisma: PrismaClient,
): AlertsDigestRepository {
  return {
    async findPendingDigestMatches({ frequency, windowStart, windowEnd }) {
      const rows = await prisma.savedSearchMatch.findMany({
        where: {
          notifiedAt: null,
          createdAt: { gte: windowStart, lte: windowEnd },
          savedSearch: {
            alertFrequency: frequency,
            isPaused: false,
            deletedAt: null,
            user: {
              status: 'ACTIVE',
              deletedAt: null,
            },
          },
          listing: {
            status: 'ACTIVE',
            deletedAt: null,
          },
        },
        select: {
          savedSearchId: true,
          listingId: true,
          savedSearch: {
            select: {
              id: true,
              name: true,
              userId: true,
              user: {
                select: {
                  language: true,
                  alertPrefs: true,
                },
              },
            },
          },
          listing: {
            select: {
              id: true,
              title: true,
              priceInr: true,
              localityName: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      });

      return rows.map((row): PendingDigestMatchRow => {
        const alertPrefs = isPlainRecord(row.savedSearch.user.alertPrefs)
          ? row.savedSearch.user.alertPrefs
          : {};
        const pushEnabled = alertPrefs.pushEnabled !== false;
        return {
          matchId: encodeCompositeMatchId(row.savedSearchId, row.listingId),
          savedSearchId: row.savedSearchId,
          savedSearchName: row.savedSearch.name,
          userId: row.savedSearch.userId,
          language: row.savedSearch.user.language === 'ml' ? 'ml' : 'en',
          listingId: row.listingId,
          listingTitle: row.listing.title,
          priceInr: row.listing.priceInr,
          localityName: row.listing.localityName,
          pushEnabled,
        };
      });
    },

    createDigestNotification({
      userId,
      title,
      body,
      titleEn,
      titleMl,
      bodyEn,
      bodyMl,
      deepLink,
      dataJson,
    }) {
      const frequency = dataJson.frequency === 'WEEKLY' ? 'WEEKLY' : 'DAILY';
      const dateTag = typeof dataJson.dateTag === 'string' ? dataJson.dateTag : '';
      const dedupKey = dateTag ? `alerts_digest:${frequency.toLowerCase()}:${dateTag}` : null;

      return prisma.notification.create({
        data: {
          userId,
          type: 'SYSTEM',
          titleEn: titleEn ?? title,
          titleMl: titleMl ?? title,
          bodyEn: bodyEn ?? body,
          bodyMl: bodyMl ?? body,
          deepLink,
          ...(dedupKey ? { dedupKey } : {}),
          dataJson: dataJson as Prisma.InputJsonValue,
        },
        select: { id: true },
      });
    },

    async markMatchesNotified({ matchIds, notifiedAt }) {
      const pairs = matchIds
        .map((id) => decodeCompositeMatchId(id))
        .filter((pair): pair is { savedSearchId: string; listingId: string } => pair !== null);
      if (pairs.length === 0) {
        return 0;
      }

      const uniqueSearchIds = Array.from(new Set(pairs.map((p) => p.savedSearchId)));
      const updated = await prisma.savedSearchMatch.updateMany({
        where: {
          OR: pairs.map((p) => ({
            savedSearchId: p.savedSearchId,
            listingId: p.listingId,
          })),
        },
        data: { notifiedAt },
      });

      await prisma.savedSearch.updateMany({
        where: { id: { in: uniqueSearchIds } },
        data: { lastDigestAt: notifiedAt },
      });

      return updated.count;
    },
  };
}

function buildListingExpiringDedupKey(listingId: string, expiresAt: Date): string {
  const epochSec = Math.floor(expiresAt.getTime() / 1000);
  return `listing_expiring:${listingId}:${epochSec}`;
}

export function createProductionListingExpireRepository(
  prisma: PrismaClient,
  redis?: WorkerRedisClientLike,
): ListingExpireRepository {
  return {
    async findListingsApproachingExpiry({ now, reminderCutoff, limit }) {
      const candidates = await prisma.listing.findMany({
        where: {
          status: 'ACTIVE',
          deletedAt: null,
          expiresAt: {
            gt: now,
            lte: reminderCutoff,
          },
        },
        select: {
          id: true,
          sellerId: true,
          title: true,
          expiresAt: true,
        },
        orderBy: { expiresAt: 'asc' },
        take: limit,
      });

      const withExpiry = candidates.filter(
        (c): c is { id: string; sellerId: string; title: string; expiresAt: Date } =>
          c.expiresAt !== null,
      );
      if (withExpiry.length === 0) {
        return [];
      }

      const dedupKeys = withExpiry.map((c) => buildListingExpiringDedupKey(c.id, c.expiresAt));
      const existingNotifs = await prisma.notification.findMany({
        where: {
          dedupKey: { in: dedupKeys },
        },
        select: { dedupKey: true },
      });
      const sentDedupSet = new Set(
        existingNotifs
          .map((n) => n.dedupKey)
          .filter((k): k is string => typeof k === 'string'),
      );

      return withExpiry.filter(
        (c): c is ExpiringListingRow =>
          !sentDedupSet.has(buildListingExpiringDedupKey(c.id, c.expiresAt)),
      );
    },

    async markExpiryReminderSent({ listingId }) {
      const listing = await prisma.listing.findUnique({
        where: { id: listingId },
        select: {
          id: true,
          sellerId: true,
          status: true,
          deletedAt: true,
          expiresAt: true,
        },
      });
      if (!listing || listing.status !== 'ACTIVE' || listing.deletedAt !== null || !listing.expiresAt) {
        return false;
      }

      const dedupKey = buildListingExpiringDedupKey(listing.id, listing.expiresAt);
      const existing = await prisma.notification.findUnique({
        where: {
          userId_dedupKey: {
            userId: listing.sellerId,
            dedupKey,
          },
        },
        select: { id: true },
      });
      if (existing) {
        return false;
      }

      if (redis) {
        const lockResult = await redis.set(`lock:${dedupKey}`, '1', 'EX', 14 * 86_400, 'NX');
        if (lockResult !== 'OK') {
          return false;
        }
      }

      return true;
    },

    async findPastDueActiveListings({ now, limit }) {
      const rows = await prisma.listing.findMany({
        where: {
          status: 'ACTIVE',
          deletedAt: null,
          expiresAt: {
            not: null,
            lte: now,
          },
        },
        select: {
          id: true,
          sellerId: true,
          title: true,
          expiresAt: true,
        },
        orderBy: { expiresAt: 'asc' },
        take: limit,
      });

      return rows.filter(
        (r): r is ExpiringListingRow => r.expiresAt !== null,
      );
    },

    async expireActiveListingCas({ listingId, expiredAt }) {
      const updated = await prisma.listing.updateMany({
        where: {
          id: listingId,
          status: 'ACTIVE',
          deletedAt: null,
          expiresAt: { lte: expiredAt },
        },
        data: {
          status: 'EXPIRED',
          updatedAt: expiredAt,
          version: { increment: 1 },
        },
      });
      return updated.count > 0;
    },

    async createNotification(input) {
      const listingId =
        typeof input.dataJson.listingId === 'string' ? input.dataJson.listingId : '';
      const expiresAtRaw =
        typeof input.dataJson.expiresAt === 'string' ? new Date(input.dataJson.expiresAt) : null;
      const validExpiresAt =
        expiresAtRaw && !Number.isNaN(expiresAtRaw.getTime()) ? expiresAtRaw : null;

      const dedupKey =
        input.type === 'LISTING_EXPIRING' && listingId && validExpiresAt
          ? buildListingExpiringDedupKey(listingId, validExpiresAt)
          : null;

      const listingRow = listingId
        ? await prisma.listing.findUnique({
            where: { id: listingId },
            select: { title: true },
          })
        : null;
      const vars: Record<string, string | number> = listingRow
        ? { listingTitle: listingRow.title, listingId }
        : {};
      const copy = renderBilingualFallback(input.type, input.title, input.body, vars);

      try {
        return await prisma.notification.create({
          data: {
            userId: input.userId,
            type: input.type,
            titleEn: copy.titleEn,
            titleMl: copy.titleMl,
            bodyEn: copy.bodyEn,
            bodyMl: copy.bodyMl,
            deepLink: input.deepLink,
            ...(dedupKey ? { dedupKey } : {}),
            dataJson: input.dataJson as Prisma.InputJsonValue,
          },
          select: { id: true },
        });
      } catch (err) {
        if (dedupKey && isPrismaUniqueConstraintError(err)) {
          const existing = await prisma.notification.findUnique({
            where: {
              userId_dedupKey: {
                userId: input.userId,
                dedupKey,
              },
            },
            select: { id: true },
          });
          if (existing) {
            return existing;
          }
        }
        throw err;
      }
    },
  };
}

export function createProductionNotificationsPushRepository(
  prisma: PrismaClient,
): NotificationsPushRepository {
  return {
    async getUserLanguage(userId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { language: true },
      });
      if (!user) {
        return null;
      }
      return user.language === 'ml' ? 'ml' : 'en';
    },

    async listActiveDeviceTokens(userId) {
      const devices = await prisma.device.findMany({
        where: {
          userId,
          pushEnabled: true,
          revokedAt: null,
          user: {
            status: 'ACTIVE',
            deletedAt: null,
          },
        },
        select: {
          id: true,
          pushToken: true,
          platform: true,
        },
      });
      return devices.map(
        (d): PushRecipientDevice => ({
          id: d.id,
          token: d.pushToken,
          platform: d.platform,
        }),
      );
    },

    async deleteDeviceTokens(tokenIds) {
      if (tokenIds.length === 0) {
        return 0;
      }
      const deleted = await prisma.device.deleteMany({
        where: { id: { in: [...tokenIds] } },
      });
      return deleted.count;
    },

    async markNotificationPushSent(notificationId, sentAt) {
      if (typeof prisma.notification?.updateMany !== 'function') {
        return;
      }
      try {
        await prisma.notification.updateMany({
          where: { id: notificationId },
          data: { pushSentAt: sentAt },
        });
      } catch {
        // Safe no-op if notification row does not exist or ID is invalid
      }
    },
  };
}

export function createProductionListingRiskScanRepository(
  prisma: PrismaClient,
): ListingRiskScanRepository {
  return {
    async getListingForRiskScan(listingId): Promise<RiskScanListingRecord | null> {
      const listing = await prisma.listing.findUnique({
        where: { id: listingId },
        select: {
          id: true,
          sellerId: true,
          status: true,
          deletedAt: true,
          categoryKey: true,
          title: true,
          description: true,
          attributes: true,
          priceInr: true,
          relistCount: true,
          seller: {
            select: { createdAt: true },
          },
          media: {
            where: { status: 'READY', phash: { not: null } },
            select: { phash: true },
          },
          priceValuation: {
            select: { medianInr: true },
          },
        },
      });

      if (!listing || listing.deletedAt !== null) {
        return null;
      }

      const lookback24h = new Date(Date.now() - 24 * 3_600_000);
      const sellerListingsLast24h = await prisma.listing.count({
        where: {
          sellerId: listing.sellerId,
          createdAt: { gte: lookback24h },
        },
      });

      const mediaPhashes = listing.media
        .map((m) => m.phash)
        .filter((phash): phash is bigint => phash !== null);

      return {
        id: listing.id,
        sellerId: listing.sellerId,
        status: listing.status,
        categoryKey: listing.categoryKey,
        title: listing.title,
        description: listing.description,
        attributes: isPlainRecord(listing.attributes) ? listing.attributes : {},
        sellerCreatedAt: listing.seller.createdAt,
        sellerListingsLast24h,
        priceInr: listing.priceInr,
        peerMedianPriceInr: listing.priceValuation?.medianInr ?? null,
        relistCount: listing.relistCount,
        mediaPhashes,
      };
    },

    createRiskSignal(input: RiskSignalCreateInput) {
      return prisma.riskSignal.create({
        data: {
          targetType: 'LISTING',
          targetId: input.listingId,
          listingId: input.listingId,
          signalType: input.signalType,
          riskLevel: input.riskLevel,
          score: Math.max(0, Math.min(100, Math.round(input.score))),
          details: input.details as Prisma.InputJsonValue,
        },
        select: { id: true },
      });
    },

    async quarantineListingToPendingReview({ listingId, riskScore, riskLevel }) {
      const updated = await prisma.listing.updateMany({
        where: {
          id: listingId,
          status: 'ACTIVE',
          deletedAt: null,
        },
        data: {
          status: 'PENDING_REVIEW',
          riskScore: Math.max(0, Math.min(100, Math.round(riskScore))),
          riskLevel,
          updatedAt: new Date(),
          version: { increment: 1 },
        },
      });
      return updated.count > 0;
    },

    async updateListingRiskSummary({ listingId, riskScore, riskLevel }) {
      await prisma.listing.updateMany({
        where: { id: listingId },
        data: {
          riskScore: Math.max(0, Math.min(100, Math.round(riskScore))),
          riskLevel,
        },
      });
    },

    async findCrossSellerPhashDupes({ listingId, sellerId, phash, maxHammingDistance }) {
      const matches = await queryPhashDupes(
        {
          phash,
          excludeListingId: listingId,
          excludeSellerId: sellerId,
          maxHammingDistance,
        },
        prisma,
      );
      return matches.map((m) => ({
        mediaId: m.mediaId,
        listingId: m.listingId,
        hammingDistance: m.hammingDistance,
        crossSellerMatch: m.crossSellerMatch,
      }));
    },
  };
}

interface RawMcpAuditAggregateRow {
  tool_name: string;
  user_id: string | null;
  api_token_id: string | null;
  total_calls: number;
  error_calls: number;
  quota_exceeded_calls: number;
  avg_duration_ms: number;
  total_result_count: number;
}

const MCP_ROLLUP_EVENT_NAME = 'mcp.audit_daily_rollup' as const;

function buildMcpRollupSessionKey(row: McpAuditDailyAggregateRow): string {
  return `mcp_rollup:${row.utcDate}:${row.toolName}:${row.userId ?? 'anon'}:${row.apiTokenId ?? 'none'}`;
}

export function createProductionMcpAuditRollupRepository(
  prisma: PrismaClient,
): McpAuditRollupRepository {
  return {
    async aggregateLogsForUtcDate({ utcDate, dayStart, dayEnd }) {
      const rows = await prisma.$queryRaw<RawMcpAuditAggregateRow[]>`
        SELECT
          tool_name,
          user_id,
          api_token_id,
          COUNT(*)::int AS total_calls,
          COUNT(*) FILTER (WHERE status_code = 'ERROR')::int AS error_calls,
          COUNT(*) FILTER (WHERE status_code = 'QUOTA_EXCEEDED')::int AS quota_exceeded_calls,
          COALESCE(ROUND(AVG(duration_ms))::int, 0) AS avg_duration_ms,
          COALESCE(SUM(COALESCE(result_count, 0))::int, 0) AS total_result_count
        FROM public.mcp_audit_logs
        WHERE created_at >= ${dayStart}
          AND created_at < ${dayEnd}
        GROUP BY tool_name, user_id, api_token_id
        ORDER BY tool_name ASC
      `;

      return rows.map(
        (r): McpAuditDailyAggregateRow => ({
          utcDate,
          toolName: r.tool_name,
          userId: r.user_id,
          apiTokenId: r.api_token_id,
          totalCalls: r.total_calls,
          errorCalls: r.error_calls,
          quotaExceededCalls: r.quota_exceeded_calls,
          avgDurationMs: r.avg_duration_ms,
          totalResultCount: r.total_result_count,
        }),
      );
    },

    async upsertDailyRollupRows(rows) {
      if (rows.length === 0) {
        return 0;
      }
      const sessionKeys = rows.map((r) => buildMcpRollupSessionKey(r));
      await prisma.$transaction([
        prisma.analyticsEvent.deleteMany({
          where: {
            eventName: MCP_ROLLUP_EVENT_NAME,
            sessionId: { in: sessionKeys },
          },
        }),
        prisma.analyticsEvent.createMany({
          data: rows.map((row) => ({
            eventName: MCP_ROLLUP_EVENT_NAME,
            userId: row.userId,
            sessionId: buildMcpRollupSessionKey(row),
            occurredAt: new Date(`${row.utcDate}T00:00:00.000Z`),
            properties: {
              utcDate: row.utcDate,
              toolName: row.toolName,
              apiTokenId: row.apiTokenId,
              totalCalls: row.totalCalls,
              errorCalls: row.errorCalls,
              quotaExceededCalls: row.quotaExceededCalls,
              avgDurationMs: row.avgDurationMs,
              totalResultCount: row.totalResultCount,
            },
          })),
        }),
      ]);
      return rows.length;
    },

    async deleteExpiredRawLogs(olderThan) {
      const deleted = await prisma.mcpAuditLog.deleteMany({
        where: { createdAt: { lt: olderThan } },
      });
      return deleted.count;
    },
  };
}

const LISTING_KEY_UUID_RE =
  /^listings\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\//i;

export function createProductionDpdpPurgeHelpers(prisma: PrismaClient): Pick<
  DpdpPurgeDeps,
  'getProtectedSoldObjectKeys' | 'listUserRedisKeys'
> {
  return {
    async getProtectedSoldObjectKeys(keys) {
      if (keys.length === 0) {
        return new Set<string>();
      }

      const candidateListingIds = new Set<string>();
      for (const key of keys) {
        const match = LISTING_KEY_UUID_RE.exec(key);
        if (match?.[1]) {
          candidateListingIds.add(match[1]);
        }
      }

      const [soldListings, soldRawMedia] = await Promise.all([
        candidateListingIds.size > 0
          ? prisma.listing.findMany({
              where: {
                id: { in: [...candidateListingIds] },
                status: 'SOLD',
              },
              select: { id: true },
            })
          : Promise.resolve([]),
        prisma.listingMedia.findMany({
          where: {
            objectKeyRaw: { in: [...keys] },
            listing: { status: 'SOLD' },
          },
          select: {
            objectKeyRaw: true,
            listingId: true,
          },
        }),
      ]);

      const soldListingIdSet = new Set<string>([
        ...soldListings.map((l) => l.id.toLowerCase()),
        ...soldRawMedia.map((m) => m.listingId.toLowerCase()),
      ]);
      const soldRawKeySet = new Set<string>(soldRawMedia.map((m) => m.objectKeyRaw));

      const protectedKeys = new Set<string>();
      for (const key of keys) {
        if (soldRawKeySet.has(key)) {
          protectedKeys.add(key);
          continue;
        }
        const match = LISTING_KEY_UUID_RE.exec(key);
        if (match?.[1] && soldListingIdSet.has(match[1].toLowerCase())) {
          protectedKeys.add(key);
        }
      }
      return protectedKeys;
    },

    async listUserRedisKeys(userId) {
      const tokens = await prisma.apiToken.findMany({
        where: { userId },
        select: { id: true, tokenHash: true },
      });
      const keys = [
        `mcp:quota:${userId}`,
        `kyc:user:${userId}`,
        ...tokens.flatMap((t) => [`auth:pat:${t.tokenHash}`, `mcp:token:${t.id}`]),
      ];
      return keys;
    },
  };
}

export function createProductionMediaRepositories(prisma: PrismaClient) {
  return {
    mediaProcess: createPrismaMediaProcessRepository(
      prisma as unknown as PrismaMediaProcessClientLike,
    ),
    mediaGc: createPrismaMediaGcRepository(prisma as unknown as PrismaMediaGcClientLike),
  };
}
