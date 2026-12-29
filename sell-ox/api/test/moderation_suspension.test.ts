import type { BrowseListingRow, MapViewportResult, PrismaClient } from '@sellox/db';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  signAccessToken,
} from '../src/app.js';
import { SYSTEM_AUTO_MODERATOR_ID } from '../src/modules/me/appeals.js';
import mapRoutes from '../src/modules/map/routes.js';
import searchRoutes from '../src/modules/search/routes.js';

const TEST_JWT_SECRET = 'test-jwt-access-secret-minimum-32-chars-active!';

const ESTABLISHED_SELLER_ID = '10000000-0000-4000-8000-000000000010';
const NEW_UNVERIFIED_SELLER_ID = '10000000-0000-4000-8000-000000000011';
const REPORTER_1_ID = '20000000-0000-4000-8000-000000000001';
const REPORTER_2_ID = '20000000-0000-4000-8000-000000000002';
const UNVERIFIED_REPORTER_ID = '20000000-0000-4000-8000-000000000003';
const MODERATOR_ID = '30000000-0000-4000-8000-000000000001';

const LISTING_ESTABLISHED_ID = '40000000-0000-4000-8000-000000000001';
const LISTING_NEW_SELLER_ID = '40000000-0000-4000-8000-000000000002';
const LISTING_OTHER_ID = '40000000-0000-4000-8000-000000000003';

const NOW = new Date('2026-12-29T10:00:00.000Z');
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

interface MockUserRow {
  id: string;
  role: 'USER' | 'MODERATOR' | 'ADMIN';
  status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  displayName: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  govtIdVerified: boolean;
  trustScore: number;
  quotaTier: 'FREE' | 'PRO';
  suspendedUntil: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
}

interface MockListingRow {
  id: string;
  publicCode: string;
  sellerId: string;
  modeKey: string;
  categoryKey: string;
  listingType: 'SALE' | 'RENT' | 'GIVEAWAY';
  status:
    | 'DRAFT'
    | 'PENDING_REVIEW'
    | 'ACTIVE'
    | 'RESERVED'
    | 'SOLD'
    | 'EXPIRED'
    | 'PAUSED'
    | 'REJECTED'
    | 'REMOVED';
  title: string;
  priceInr: number;
  localityName: string;
  district: string;
  publicLat: number;
  publicLng: number;
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  quarantinedAt: Date | null;
  quarantineReason: string | null;
  boostedUntil: Date | null;
  publishedAt: Date | null;
  deletedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

interface MockReportRow {
  id: string;
  reporterId: string;
  targetType: 'LISTING' | 'USER' | 'MESSAGE';
  targetId: string;
  targetListingId: string | null;
  targetUserId: string | null;
  targetMessageId: string | null;
  reason: string;
  details: string | null;
  status: 'OPEN' | 'IN_REVIEW' | 'ACTIONED' | 'DISMISSED';
  assignedToId: string | null;
  resolvedAt: Date | null;
  version: number;
  createdAt: Date;
}

interface MockHiddenListingRow {
  userId: string;
  listingId: string;
  reason: string | null;
  createdAt: Date;
}

interface MockModerationActionRow {
  id: string;
  moderatorId: string | null;
  reportId: string | null;
  targetType: 'LISTING' | 'USER' | 'MESSAGE';
  targetId: string;
  targetListingId: string | null;
  targetUserId: string | null;
  targetMessageId: string | null;
  actionType: string;
  reasonCode: string;
  notes: string | null;
  createdAt: Date;
}

interface MockAppealRow {
  id: string;
  moderationActionId: string;
  appellantId: string;
  reviewerId: string | null;
  status: 'SUBMITTED' | 'IN_REVIEW' | 'UPHELD' | 'OVERTURNED';
  reasonText: string;
  evidenceMediaIds: string[];
  decisionNote: string | null;
  decidedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

interface MockRiskSignalRow {
  id: string;
  targetType: string;
  targetId: string;
  listingId: string | null;
  signalType: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  score: number;
  details: Record<string, unknown>;
  resolvedAt: Date | null;
  createdAt: Date;
}

interface MockStrikeRow {
  id: string;
  userId: string;
  listingId: string | null;
  moderationActionId: string | null;
  reasonCode: string;
  severity: string;
  expiresAt: Date;
  createdAt: Date;
}

interface MockNotificationRow {
  id: string;
  userId: string;
  type: string;
  titleEn: string;
  titleMl: string;
  bodyEn: string;
  bodyMl: string;
  deepLink: string | null;
  dataJson: unknown;
  dedupKey: string | null;
  readAt: Date | null;
  createdAt: Date;
}

function createModerationTestStore() {
  const users = new Map<string, MockUserRow>([
    [
      ESTABLISHED_SELLER_ID,
      {
        id: ESTABLISHED_SELLER_ID,
        role: 'USER',
        status: 'ACTIVE',
        displayName: 'Established Seller',
        phoneVerified: true,
        emailVerified: true,
        govtIdVerified: true,
        trustScore: 80,
        quotaTier: 'FREE',
        suspendedUntil: null,
        deletedAt: null,
        createdAt: new Date(NOW.getTime() - 60 * MS_PER_DAY),
      },
    ],
    [
      NEW_UNVERIFIED_SELLER_ID,
      {
        id: NEW_UNVERIFIED_SELLER_ID,
        role: 'USER',
        status: 'ACTIVE',
        displayName: 'Brand New Seller',
        phoneVerified: false,
        emailVerified: false,
        govtIdVerified: false,
        trustScore: 40,
        quotaTier: 'FREE',
        suspendedUntil: null,
        deletedAt: null,
        createdAt: new Date(NOW.getTime() - 6 * MS_PER_HOUR),
      },
    ],
    [
      REPORTER_1_ID,
      {
        id: REPORTER_1_ID,
        role: 'USER',
        status: 'ACTIVE',
        displayName: 'Verified Reporter One',
        phoneVerified: true,
        emailVerified: true,
        govtIdVerified: false,
        trustScore: 65,
        quotaTier: 'FREE',
        suspendedUntil: null,
        deletedAt: null,
        createdAt: new Date(NOW.getTime() - 10 * MS_PER_DAY),
      },
    ],
    [
      REPORTER_2_ID,
      {
        id: REPORTER_2_ID,
        role: 'USER',
        status: 'ACTIVE',
        displayName: 'Verified Reporter Two',
        phoneVerified: true,
        emailVerified: true,
        govtIdVerified: true,
        trustScore: 85,
        quotaTier: 'FREE',
        suspendedUntil: null,
        deletedAt: null,
        createdAt: new Date(NOW.getTime() - 30 * MS_PER_DAY),
      },
    ],
    [
      UNVERIFIED_REPORTER_ID,
      {
        id: UNVERIFIED_REPORTER_ID,
        role: 'USER',
        status: 'ACTIVE',
        displayName: 'Unverified Reporter',
        phoneVerified: false,
        emailVerified: false,
        govtIdVerified: false,
        trustScore: 50,
        quotaTier: 'FREE',
        suspendedUntil: null,
        deletedAt: null,
        createdAt: new Date(NOW.getTime() - 5 * MS_PER_DAY),
      },
    ],
    [
      MODERATOR_ID,
      {
        id: MODERATOR_ID,
        role: 'MODERATOR',
        status: 'ACTIVE',
        displayName: 'Trust Moderator',
        phoneVerified: true,
        emailVerified: true,
        govtIdVerified: true,
        trustScore: 100,
        quotaTier: 'FREE',
        suspendedUntil: null,
        deletedAt: null,
        createdAt: new Date(NOW.getTime() - 120 * MS_PER_DAY),
      },
    ],
  ]);

  const listings = new Map<string, MockListingRow>([
    [
      LISTING_ESTABLISHED_ID,
      {
        id: LISTING_ESTABLISHED_ID,
        publicCode: 'SOX-1001',
        sellerId: ESTABLISHED_SELLER_ID,
        modeKey: 'gadgets',
        categoryKey: 'gadgets.mobile',
        listingType: 'SALE',
        status: 'ACTIVE',
        title: 'Used iPhone 15 Pro 256GB',
        priceInr: 72000,
        localityName: 'Edappally',
        district: 'Ernakulam',
        publicLat: 10.0261,
        publicLng: 76.3125,
        riskScore: 10,
        riskLevel: 'LOW',
        quarantinedAt: null,
        quarantineReason: null,
        boostedUntil: null,
        publishedAt: new Date(NOW.getTime() - 2 * MS_PER_DAY),
        deletedAt: null,
        version: 1,
        createdAt: new Date(NOW.getTime() - 2 * MS_PER_DAY),
        updatedAt: new Date(NOW.getTime() - 2 * MS_PER_DAY),
      },
    ],
    [
      LISTING_NEW_SELLER_ID,
      {
        id: LISTING_NEW_SELLER_ID,
        publicCode: 'SOX-1002',
        sellerId: NEW_UNVERIFIED_SELLER_ID,
        modeKey: 'gadgets',
        categoryKey: 'gadgets.mobile',
        listingType: 'SALE',
        status: 'ACTIVE',
        title: 'Brand New Sealed MacBook Air M3',
        priceInr: 25000,
        localityName: 'Kakkanad',
        district: 'Ernakulam',
        publicLat: 10.0159,
        publicLng: 76.3419,
        riskScore: 20,
        riskLevel: 'LOW',
        quarantinedAt: null,
        quarantineReason: null,
        boostedUntil: null,
        publishedAt: new Date(NOW.getTime() - 2 * MS_PER_HOUR),
        deletedAt: null,
        version: 1,
        createdAt: new Date(NOW.getTime() - 2 * MS_PER_HOUR),
        updatedAt: new Date(NOW.getTime() - 2 * MS_PER_HOUR),
      },
    ],
    [
      LISTING_OTHER_ID,
      {
        id: LISTING_OTHER_ID,
        publicCode: 'SOX-1003',
        sellerId: ESTABLISHED_SELLER_ID,
        modeKey: 'gadgets',
        categoryKey: 'gadgets.mobile',
        listingType: 'SALE',
        status: 'ACTIVE',
        title: 'Samsung Galaxy S24 Ultra',
        priceInr: 68000,
        localityName: 'Aluva',
        district: 'Ernakulam',
        publicLat: 10.1076,
        publicLng: 76.3516,
        riskScore: 5,
        riskLevel: 'LOW',
        quarantinedAt: null,
        quarantineReason: null,
        boostedUntil: null,
        publishedAt: new Date(NOW.getTime() - 3 * MS_PER_DAY),
        deletedAt: null,
        version: 1,
        createdAt: new Date(NOW.getTime() - 3 * MS_PER_DAY),
        updatedAt: new Date(NOW.getTime() - 3 * MS_PER_DAY),
      },
    ],
  ]);

  const reports: MockReportRow[] = [];
  const hiddenListings: MockHiddenListingRow[] = [];
  const moderationActions = new Map<string, MockModerationActionRow>();
  const appeals = new Map<string, MockAppealRow>();
  const riskSignals: MockRiskSignalRow[] = [];
  const strikes: MockStrikeRow[] = [];
  const notifications: MockNotificationRow[] = [];

  const prisma = {
    $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      return fn(prisma);
    },
    $queryRaw: async (sqlObj: { values?: unknown[] }) => {
      // Used by findAppealForUpdate (`SELECT ... FROM public.moderation_appeals WHERE id = $1::uuid FOR UPDATE`)
      const values = sqlObj?.values ?? [];
      const appealId = typeof values[0] === 'string' ? values[0] : '';
      const row = appeals.get(appealId);
      if (!row) return [];
      return [
        {
          id: row.id,
          moderation_action_id: row.moderationActionId,
          appellant_id: row.appellantId,
          reviewer_id: row.reviewerId,
          status: row.status,
          reason_text: row.reasonText,
          evidence_media_ids: row.evidenceMediaIds,
          decision_note: row.decisionNote,
          decided_at: row.decidedAt,
          version: row.version,
          created_at: row.createdAt,
          updated_at: row.updatedAt,
        },
      ];
    },
    $disconnect: async () => undefined,
    user: {
      findUnique: async (args: { where: { id: string } }) => {
        const u = users.get(args.where.id);
        return u ? { ...u } : null;
      },
      update: async (args: { where: { id: string }; data: Record<string, unknown> }) => {
        const u = users.get(args.where.id);
        if (!u) throw new Error('User not found');
        Object.assign(u, args.data);
        return { ...u };
      },
    },
    listing: {
      findUnique: async (args: { where: { id: string }; select?: Record<string, unknown> }) => {
        const l = listings.get(args.where.id);
        if (!l) return null;
        const seller = users.get(l.sellerId);
        return {
          ...l,
          seller: seller ? { ...seller } : undefined,
        };
      },
      findMany: async (args: { where?: Record<string, unknown> }) => {
        const out = [];
        for (const l of listings.values()) {
          if (l.deletedAt !== null) continue;
          const seller = users.get(l.sellerId)!;
          const openReports = reports.filter(
            (r) =>
              r.targetType === 'LISTING' &&
              r.targetId === l.id &&
              (r.status === 'OPEN' || r.status === 'IN_REVIEW'),
          );
          const openSignals = riskSignals.filter(
            (s) => s.targetId === l.id && s.resolvedAt === null,
          );
          const where = args.where ?? {};
          const matchesStatus =
            where.status !== undefined ? l.status === where.status : true;
          const matchesRisk =
            where.riskLevel !== undefined ? l.riskLevel === where.riskLevel : true;
          const matchesReports =
            where.reports !== undefined ? openReports.length > 0 : true;
          const matchesOr = Array.isArray(where.OR)
            ? l.status === 'PENDING_REVIEW' ||
              l.riskLevel === 'HIGH' ||
              openReports.length > 0
            : true;
          if (matchesStatus && matchesRisk && matchesReports && matchesOr) {
            out.push({
              ...l,
              media: [],
              seller: { ...seller },
              riskSignals: openSignals,
              reports: openReports,
            });
          }
        }
        return out;
      },
      updateMany: async (args: {
        where: { id?: string; status?: string; deletedAt?: null };
        data: Record<string, unknown>;
      }) => {
        let count = 0;
        for (const l of listings.values()) {
          if (args.where.id && l.id !== args.where.id) continue;
          if (args.where.status && l.status !== args.where.status) continue;
          if (args.where.deletedAt === null && l.deletedAt !== null) continue;
          const { version, ...rest } = args.data;
          Object.assign(l, rest);
          if (version && typeof version === 'object' && 'increment' in version) {
            l.version += Number((version as { increment: number }).increment);
          }
          count += 1;
        }
        return { count };
      },
    },
    report: {
      count: async (args: {
        where: {
          reporterId?: string;
          targetType?: string;
          targetId?: string;
          createdAt?: { gte: Date };
        };
      }) => {
        return reports.filter((r) => {
          if (args.where.reporterId && r.reporterId !== args.where.reporterId) return false;
          if (args.where.targetType && r.targetType !== args.where.targetType) return false;
          if (args.where.targetId && r.targetId !== args.where.targetId) return false;
          if (args.where.createdAt?.gte && r.createdAt < args.where.createdAt.gte) return false;
          return true;
        }).length;
      },
      findMany: async (args: {
        where?: {
          targetType?: string;
          targetId?: string | { in: string[] };
          reporterId?: { not: string };
          status?: { in: string[] };
          createdAt?: { gte: Date };
          reason?: { in?: string[]; notIn?: string[] };
          reporter?: { phoneVerified: boolean };
        };
        distinct?: string[];
      }) => {
        const w = args.where ?? {};
        let rows = reports.filter((r) => {
          if (w.targetType && r.targetType !== w.targetType) return false;
          if (typeof w.targetId === 'string' && r.targetId !== w.targetId) return false;
          if (
            w.targetId &&
            typeof w.targetId === 'object' &&
            !w.targetId.in.includes(r.targetId)
          ) {
            return false;
          }
          if (w.reporterId?.not && r.reporterId === w.reporterId.not) return false;
          if (w.status?.in && !w.status.in.includes(r.status)) return false;
          if (w.createdAt?.gte && r.createdAt < w.createdAt.gte) return false;
          if (w.reason?.in && !w.reason.in.includes(r.reason)) return false;
          if (w.reason?.notIn && w.reason.notIn.includes(r.reason)) return false;
          if (w.reporter?.phoneVerified !== undefined) {
            const rep = users.get(r.reporterId);
            if (!rep || rep.phoneVerified !== w.reporter.phoneVerified) return false;
          }
          return true;
        });

        if (args.distinct?.includes('reporterId')) {
          const seen = new Set<string>();
          rows = rows.filter((r) => {
            if (seen.has(r.reporterId)) return false;
            seen.add(r.reporterId);
            return true;
          });
        }

        return rows.map((r) => ({
          ...r,
          reporter: users.get(r.reporterId)!,
        }));
      },
      create: async (args: { data: Omit<MockReportRow, 'assignedToId' | 'resolvedAt' | 'version'> }) => {
        const row: MockReportRow = {
          id: args.data.id ?? crypto.randomUUID(),
          reporterId: args.data.reporterId,
          targetType: args.data.targetType,
          targetId: args.data.targetId,
          targetListingId: args.data.targetListingId ?? null,
          targetUserId: args.data.targetUserId ?? null,
          targetMessageId: args.data.targetMessageId ?? null,
          reason: args.data.reason,
          details: args.data.details ?? null,
          status: args.data.status,
          assignedToId: null,
          resolvedAt: null,
          version: 1,
          createdAt: args.data.createdAt ?? NOW,
        };
        reports.push(row);
        return { ...row };
      },
    },
    hiddenListing: {
      upsert: async (args: {
        where: { userId_listingId: { userId: string; listingId: string } };
        create: MockHiddenListingRow;
        update: { reason: string | null };
      }) => {
        const existing = hiddenListings.find(
          (h) =>
            h.userId === args.where.userId_listingId.userId &&
            h.listingId === args.where.userId_listingId.listingId,
        );
        if (existing) {
          existing.reason = args.update.reason;
          return { ...existing };
        }
        const row: MockHiddenListingRow = { ...args.create };
        hiddenListings.push(row);
        return { ...row };
      },
      findMany: async (args: { where: { userId: string } }) => {
        return hiddenListings
          .filter((h) => h.userId === args.where.userId)
          .map((h) => ({ listingId: h.listingId }));
      },
    },
    riskSignal: {
      create: async (args: { data: Omit<MockRiskSignalRow, 'id' | 'resolvedAt'> }) => {
        const row: MockRiskSignalRow = {
          id: crypto.randomUUID(),
          targetType: args.data.targetType,
          targetId: args.data.targetId,
          listingId: args.data.listingId ?? null,
          signalType: args.data.signalType,
          riskLevel: args.data.riskLevel,
          score: args.data.score,
          details: args.data.details ?? {},
          resolvedAt: null,
          createdAt: args.data.createdAt ?? NOW,
        };
        riskSignals.push(row);
        return { ...row };
      },
      updateMany: async (args: { where: { targetId: string; resolvedAt: null }; data: { resolvedAt: Date } }) => {
        let count = 0;
        for (const s of riskSignals) {
          if (s.targetId === args.where.targetId && s.resolvedAt === null) {
            s.resolvedAt = args.data.resolvedAt;
            count += 1;
          }
        }
        return { count };
      },
    },
    moderationAction: {
      create: async (args: { data: MockModerationActionRow }) => {
        const row: MockModerationActionRow = {
          id: args.data.id ?? crypto.randomUUID(),
          moderatorId: args.data.moderatorId ?? null,
          reportId: args.data.reportId ?? null,
          targetType: args.data.targetType,
          targetId: args.data.targetId,
          targetListingId: args.data.targetListingId ?? null,
          targetUserId: args.data.targetUserId ?? null,
          targetMessageId: args.data.targetMessageId ?? null,
          actionType: args.data.actionType,
          reasonCode: args.data.reasonCode,
          notes: args.data.notes ?? null,
          createdAt: args.data.createdAt ?? NOW,
        };
        moderationActions.set(row.id, row);
        return { ...row };
      },
      findUnique: async (args: { where: { id: string } }) => {
        const action = moderationActions.get(args.where.id);
        if (!action) return null;
        const listing = action.targetListingId
          ? listings.get(action.targetListingId) ?? null
          : action.targetType === 'LISTING'
            ? listings.get(action.targetId) ?? null
            : null;
        const user = action.targetUserId
          ? users.get(action.targetUserId) ?? null
          : action.targetType === 'USER'
            ? users.get(action.targetId) ?? null
            : null;
        return {
          ...action,
          targetListing: listing ? { id: listing.id, sellerId: listing.sellerId } : null,
          targetUser: user
            ? { id: user.id, status: user.status, suspendedUntil: user.suspendedUntil }
            : null,
          targetMessage: null,
          bannedIdentity: [],
        };
      },
    },
    moderationAppeal: {
      findUnique: async (args: { where: { moderationActionId?: string; id?: string } }) => {
        for (const a of appeals.values()) {
          if (
            args.where.moderationActionId &&
            a.moderationActionId === args.where.moderationActionId
          ) {
            return { ...a };
          }
          if (args.where.id && a.id === args.where.id) {
            return { ...a };
          }
        }
        return null;
      },
      create: async (args: { data: MockAppealRow }) => {
        const row: MockAppealRow = { ...args.data };
        appeals.set(row.id, row);
        return { ...row };
      },
      updateMany: async (args: {
        where: { id: string; version: number };
        data: Record<string, unknown>;
      }) => {
        const row = appeals.get(args.where.id);
        if (!row || row.version !== args.where.version) return { count: 0 };
        const { version, ...rest } = args.data;
        Object.assign(row, rest);
        if (version && typeof version === 'object' && 'increment' in version) {
          row.version += Number((version as { increment: number }).increment);
        }
        return { count: 1 };
      },
      findMany: async (args: {
        where?: {
          appellantId?: string;
          status?: string | { in: string[] };
          moderationAction?: {
            targetType?: string;
            targetId?: { in: string[] };
            OR?: Array<{ moderatorId: null } | { moderatorId: { not: string } }>;
          };
        };
      }) => {
        const w = args.where ?? {};
        const result = [];
        for (const a of appeals.values()) {
          const action = moderationActions.get(a.moderationActionId);
          if (!action) continue;
          if (w.appellantId && a.appellantId !== w.appellantId) continue;
          if (typeof w.status === 'string' && a.status !== w.status) continue;
          if (
            w.status &&
            typeof w.status === 'object' &&
            !w.status.in.includes(a.status)
          ) {
            continue;
          }
          if (w.moderationAction) {
            if (
              w.moderationAction.targetType &&
              action.targetType !== w.moderationAction.targetType
            ) {
              continue;
            }
            if (
              w.moderationAction.targetId?.in &&
              !w.moderationAction.targetId.in.includes(action.targetId)
            ) {
              continue;
            }
            if (w.moderationAction.OR) {
              const matchesOr = w.moderationAction.OR.some((clause) => {
                if (clause.moderatorId === null) return action.moderatorId === null;
                if (
                  typeof clause.moderatorId === 'object' &&
                  'not' in clause.moderatorId
                ) {
                  return action.moderatorId !== null && action.moderatorId !== clause.moderatorId.not;
                }
                return false;
              });
              if (!matchesOr) continue;
            }
          }
          result.push({
            ...a,
            moderationAction: {
              ...action,
              targetUser: null,
              bannedIdentity: [],
            },
          });
        }
        return result;
      },
    },
    userStrike: {
      findMany: async (args: {
        where: { userId: { in: string[] }; expiresAt: { gt: Date } };
      }) => {
        return strikes
          .filter(
            (s) =>
              args.where.userId.in.includes(s.userId) &&
              s.expiresAt.getTime() > args.where.expiresAt.gt.getTime(),
          )
          .map((s) => ({ userId: s.userId }));
      },
      create: async (args: { data: Omit<MockStrikeRow, 'id'> }) => {
        const row: MockStrikeRow = { id: crypto.randomUUID(), ...args.data };
        strikes.push(row);
        return { ...row };
      },
      count: async (args: { where: { userId: string; expiresAt: { gt: Date } } }) => {
        return strikes.filter(
          (s) =>
            s.userId === args.where.userId &&
            s.expiresAt.getTime() > args.where.expiresAt.gt.getTime(),
        ).length;
      },
    },
    notification: {
      upsert: async (args: {
        where: { userId_dedupKey: { userId: string; dedupKey: string } };
        create: Omit<MockNotificationRow, 'id' | 'readAt' | 'createdAt'>;
      }) => {
        const existing = notifications.find(
          (n) =>
            n.userId === args.where.userId_dedupKey.userId &&
            n.dedupKey === args.where.userId_dedupKey.dedupKey,
        );
        if (existing) return existing;
        const row: MockNotificationRow = {
          id: crypto.randomUUID(),
          ...args.create,
          readAt: null,
          createdAt: NOW,
        };
        notifications.push(row);
        return row;
      },
      create: async (args: { data: Omit<MockNotificationRow, 'id' | 'readAt' | 'createdAt'> }) => {
        const row: MockNotificationRow = {
          id: crypto.randomUUID(),
          ...args.data,
          dedupKey: args.data.dedupKey ?? null,
          readAt: null,
          createdAt: NOW,
        };
        notifications.push(row);
        return row;
      },
      count: async (args: { where: { userId: string; readAt: null } }) => {
        return notifications.filter(
          (n) => n.userId === args.where.userId && n.readAt === null,
        ).length;
      },
    },
  };

  return {
    prisma: prisma as unknown as PrismaClient,
    users,
    listings,
    reports,
    hiddenListings,
    moderationActions,
    appeals,
    riskSignals,
    strikes,
    notifications,
  };
}

async function makeToken(
  userId: string,
  role: 'USER' | 'MODERATOR' | 'ADMIN' = 'USER',
): Promise<string> {
  return signAccessToken(
    {
      userId,
      role,
      sessionId: `sess-${userId}`,
      lang: 'en',
    },
    { secret: TEST_JWT_SECRET },
  );
}

describe('Single-Reporter vs. Multi-Reporter Inappropriate Ad Suspension & Appeals', () => {
  const openApps: Array<{ close(): Promise<void> }> = [];

  afterEach(async () => {
    while (openApps.length > 0) {
      const app = openApps.pop();
      if (app) {
        await app.close();
      }
    }
  });

  async function bootTestApp(store: ReturnType<typeof createModerationTestStore>): Promise<FastifyInstance> {
    const app = await buildApp({
      prisma: store.prisma,
      redis: createInMemoryRedis(),
      s3: createInMemoryS3Service(),
      queues: createInMemoryQueueRegistry(),
      env: { ...process.env, JWT_ACCESS_SECRET: TEST_JWT_SECRET },
      logger: false,
    });
    openApps.push(app);
    await app.ready();
    return app;
  }

  it('hides listing for reporter on 1 standard report without quarantining or notifying seller', async () => {
    const store = createModerationTestStore();
    const app = await bootTestApp(store);

    const res = await app.inject({
      method: 'POST',
      url: '/v1/reports',
      headers: { authorization: `Bearer ${await makeToken(REPORTER_1_ID)}` },
      payload: {
        targetType: 'LISTING',
        targetId: LISTING_ESTABLISHED_ID,
        reason: 'DUPLICATE',
        details: 'Duplicate posting of the same phone',
      },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.data.hiddenForReporter).toBe(true);
    expect(body.data.quarantined).toBe(false);
    expect(body.data.quarantineReason).toBeNull();
    expect(body.data.moderationActionId).toBeNull();

    // Hidden for reporter immediately
    expect(store.hiddenListings).toHaveLength(1);
    expect(store.hiddenListings[0]).toMatchObject({
      userId: REPORTER_1_ID,
      listingId: LISTING_ESTABLISHED_ID,
    });

    // Listing stays ACTIVE and seller receives no SAFETY_ALERT
    expect(store.listings.get(LISTING_ESTABLISHED_ID)?.status).toBe('ACTIVE');
    expect(store.notifications).toHaveLength(0);
  });

  it('auto-quarantines on 2 weighted severe reports and dispatches bilingual SAFETY_ALERT to seller', async () => {
    const store = createModerationTestStore();
    const app = await bootTestApp(store);

    // 1st severe report from verified reporter 1 (weight = 1.0) -> not quarantined yet for established seller
    const res1 = await app.inject({
      method: 'POST',
      url: '/v1/reports',
      headers: { authorization: `Bearer ${await makeToken(REPORTER_1_ID)}` },
      payload: {
        targetType: 'LISTING',
        targetId: LISTING_ESTABLISHED_ID,
        reason: 'OFFENSIVE',
        details: 'Inappropriate imagery in ad',
      },
    });
    expect(res1.statusCode).toBe(201);
    expect(res1.json().data.hiddenForReporter).toBe(true);
    expect(res1.json().data.quarantined).toBe(false);
    expect(store.listings.get(LISTING_ESTABLISHED_ID)?.status).toBe('ACTIVE');
    expect(store.notifications).toHaveLength(0);

    // 2nd severe report from verified high-trust reporter 2 (weight = 1.5 -> total 2.5 >= 2.0) -> quarantined!
    const res2 = await app.inject({
      method: 'POST',
      url: '/v1/reports',
      headers: { authorization: `Bearer ${await makeToken(REPORTER_2_ID)}` },
      payload: {
        targetType: 'LISTING',
        targetId: LISTING_ESTABLISHED_ID,
        reason: 'SCAM',
        details: 'Asking for advance UPI payment',
      },
    });

    expect(res2.statusCode).toBe(201);
    const body2 = res2.json();
    expect(body2.data.hiddenForReporter).toBe(true);
    expect(body2.data.quarantined).toBe(true);
    expect(typeof body2.data.quarantineReason).toBe('string');
    expect(body2.data.moderationActionId).toBeTruthy();

    // Listing is now PENDING_REVIEW and a system ModerationAction (moderatorId: null) exists
    expect(store.listings.get(LISTING_ESTABLISHED_ID)?.status).toBe('PENDING_REVIEW');
    const sysAction = store.moderationActions.get(body2.data.moderationActionId);
    expect(sysAction).toBeDefined();
    expect(sysAction?.moderatorId).toBeNull();
    expect(sysAction?.actionType).toBe('REJECT');

    // Seller received bilingual SAFETY_ALERT notification
    expect(store.notifications).toHaveLength(1);
    expect(store.notifications[0]).toMatchObject({
      userId: ESTABLISHED_SELLER_ID,
      type: 'SAFETY_ALERT',
      deepLink: `sellox://listing/${LISTING_ESTABLISHED_ID}`,
    });
    expect(store.notifications[0]?.titleEn).toContain('Used iPhone 15 Pro 256GB');
    expect(store.notifications[0]?.titleMl).toContain('Used iPhone 15 Pro 256GB');
  });

  it('auto-quarantines on 1 severe report for a brand-new unverified seller and notifies seller', async () => {
    const store = createModerationTestStore();
    const app = await bootTestApp(store);

    const res = await app.inject({
      method: 'POST',
      url: '/v1/reports',
      headers: { authorization: `Bearer ${await makeToken(REPORTER_2_ID)}` },
      payload: {
        targetType: 'LISTING',
        targetId: LISTING_NEW_SELLER_ID,
        reason: 'PROHIBITED_ITEM',
        details: 'Suspicious brand-new account listing',
      },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.data.hiddenForReporter).toBe(true);
    expect(body.data.quarantined).toBe(true);
    expect(body.data.quarantineReason).toBeTruthy();
    expect(body.data.moderationActionId).toBeTruthy();

    expect(store.listings.get(LISTING_NEW_SELLER_ID)?.status).toBe('PENDING_REVIEW');
    expect(store.notifications).toHaveLength(1);
    expect(store.notifications[0]?.userId).toBe(NEW_UNVERIFIED_SELLER_ID);
    expect(store.notifications[0]?.type).toBe('SAFETY_ALERT');
  });

  it('excludes hidden listings from both GET /v1/search and GET /v1/map/listings for the reporter', async () => {
    const store = createModerationTestStore();
    store.hiddenListings.push({
      userId: REPORTER_1_ID,
      listingId: LISTING_ESTABLISHED_ID,
      reason: 'DUPLICATE',
      createdAt: NOW,
    });

    const mockBrowseRows: BrowseListingRow[] = [
      {
        id: LISTING_ESTABLISHED_ID,
        publicCode: 'SOX-1001',
        modeKey: 'gadgets',
        categoryKey: 'gadgets.mobile',
        listingType: 'SALE',
        status: 'ACTIVE',
        title: 'Used iPhone 15 Pro 256GB',
        priceInr: 72000,
        negotiable: true,
        priceVerdict: 'FAIR',
        condition: 'LIKE_NEW',
        openToExchange: false,
        mediaCount: 1,
        localityName: 'Edappally',
        district: 'Ernakulam',
        publicLat: 10.0261,
        publicLng: 76.3125,
        locationPrecision: 'APPROXIMATE',
        hasBoundary: false,
        attributes: {},
        thumbnail: null,
        isPromoted: false,
        boostPlan: null,
        publishedAt: NOW,
        expiresAt: null,
        createdAt: NOW,
        seller: {
          id: ESTABLISHED_SELLER_ID,
          displayName: 'Established Seller',
          avatarUrl: null,
          verifications: ['PHONE', 'GOVT_ID'],
          ratingAvg: 4.8,
        },
        distanceMeters: null,
        boundaryAreaCent: null,
      } as unknown as BrowseListingRow,
      {
        id: LISTING_OTHER_ID,
        publicCode: 'SOX-1003',
        modeKey: 'gadgets',
        categoryKey: 'gadgets.mobile',
        listingType: 'SALE',
        status: 'ACTIVE',
        title: 'Samsung Galaxy S24 Ultra',
        priceInr: 68000,
        negotiable: true,
        priceVerdict: 'FAIR',
        condition: 'LIKE_NEW',
        openToExchange: false,
        mediaCount: 1,
        localityName: 'Aluva',
        district: 'Ernakulam',
        publicLat: 10.1076,
        publicLng: 76.3516,
        locationPrecision: 'APPROXIMATE',
        hasBoundary: false,
        attributes: {},
        thumbnail: null,
        isPromoted: false,
        boostPlan: null,
        publishedAt: NOW,
        expiresAt: null,
        createdAt: NOW,
        seller: {
          id: ESTABLISHED_SELLER_ID,
          displayName: 'Established Seller',
          avatarUrl: null,
          verifications: ['PHONE', 'GOVT_ID'],
          ratingAvg: 4.8,
        },
        distanceMeters: null,
        boundaryAreaCent: null,
      } as unknown as BrowseListingRow,
    ];

    const mockViewportResult: MapViewportResult = {
      totalInViewport: 2,
      clusters: [],
      pins: [
        {
          listingId: LISTING_ESTABLISHED_ID,
          publicCode: 'SOX-1001',
          publicLat: 10.0261,
          publicLng: 76.3125,
          locationPrecision: 'APPROXIMATE',
          priceInr: 72000,
          modeKey: 'gadgets',
          categoryKey: 'gadgets.mobile',
          listingType: 'SALE',
          priceVerdict: 'FAIR',
          isPromoted: false,
          isNewSince: false,
          hasBoundary: false,
          boundary: null,
          boundaryAreaCent: null,
          attributes: {},
          thumbUrl: null,
          title: 'Used iPhone 15 Pro 256GB',
        },
        {
          listingId: LISTING_OTHER_ID,
          publicCode: 'SOX-1003',
          publicLat: 10.1076,
          publicLng: 76.3516,
          locationPrecision: 'APPROXIMATE',
          priceInr: 68000,
          modeKey: 'gadgets',
          categoryKey: 'gadgets.mobile',
          listingType: 'SALE',
          priceVerdict: 'FAIR',
          isPromoted: false,
          isNewSince: false,
          hasBoundary: false,
          boundary: null,
          boundaryAreaCent: null,
          attributes: {},
          thumbUrl: null,
          title: 'Samsung Galaxy S24 Ultra',
        },
      ],
    };

    const app = await buildApp({
      prisma: store.prisma,
      redis: createInMemoryRedis(),
      s3: createInMemoryS3Service(),
      queues: createInMemoryQueueRegistry(),
      env: { ...process.env, JWT_ACCESS_SECRET: TEST_JWT_SECRET },
      disableDefaultRoutes: true,
      logger: false,
    });

    await app.register(searchRoutes, {
      browse: async () => ({
        items: mockBrowseRows,
        nextCursor: null,
        hasMore: false,
      }),
      searchP1: async () => ({
        items: mockBrowseRows,
        nextCursor: null,
        hasMore: false,
        totalApprox: 2,
      }),
    });
    await app.register(mapRoutes, {
      queryViewport: async () => mockViewportResult,
    });
    await app.ready();
    openApps.push(app);

    const tokenRep1 = await makeToken(REPORTER_1_ID);
    const tokenRep2 = await makeToken(REPORTER_2_ID);

    // Search for reporter 1 excludes LISTING_ESTABLISHED_ID
    const searchRep1 = await app.inject({
      method: 'GET',
      url: '/v1/search?mode=gadgets&q=phone',
      headers: { authorization: `Bearer ${tokenRep1}` },
    });
    expect(searchRep1.statusCode).toBe(200);
    expect(searchRep1.json().data.map((i: { id: string }) => i.id)).toEqual([
      LISTING_OTHER_ID,
    ]);

    // Search for reporter 2 still shows both
    const searchRep2 = await app.inject({
      method: 'GET',
      url: '/v1/search?mode=gadgets&q=phone',
      headers: { authorization: `Bearer ${tokenRep2}` },
    });
    expect(searchRep2.statusCode).toBe(200);
    expect(searchRep2.json().data.map((i: { id: string }) => i.id)).toEqual([
      LISTING_ESTABLISHED_ID,
      LISTING_OTHER_ID,
    ]);

    // Map viewport for reporter 1 excludes LISTING_ESTABLISHED_ID
    const mapRep1 = await app.inject({
      method: 'GET',
      url: '/v1/map/listings?bbox=76.2,9.9,76.5,10.2&zoom=12&mode=gadgets',
      headers: { authorization: `Bearer ${tokenRep1}` },
    });
    expect(mapRep1.statusCode).toBe(200);
    expect(mapRep1.json().data.pins.map((p: { listingId: string }) => p.listingId)).toEqual([
      LISTING_OTHER_ID,
    ]);
    expect(mapRep1.json().data.totalInViewport).toBe(1);

    // Map viewport for reporter 2 still shows both
    const mapRep2 = await app.inject({
      method: 'GET',
      url: '/v1/map/listings?bbox=76.2,9.9,76.5,10.2&zoom=12&mode=gadgets',
      headers: { authorization: `Bearer ${tokenRep2}` },
    });
    expect(mapRep2.statusCode).toBe(200);
    expect(mapRep2.json().data.pins.map((p: { listingId: string }) => p.listingId)).toEqual([
      LISTING_ESTABLISHED_ID,
      LISTING_OTHER_ID,
    ]);
    expect(mapRep2.json().data.totalInViewport).toBe(2);
  });

  it('returns real strikeCount60d, verifiedReportCount, and hasOpenAppeal in GET /v1/admin/moderation/queue', async () => {
    const store = createModerationTestStore();

    // Put LISTING_ESTABLISHED_ID in PENDING_REVIEW
    const listing = store.listings.get(LISTING_ESTABLISHED_ID)!;
    listing.status = 'PENDING_REVIEW';
    listing.riskLevel = 'HIGH';
    listing.riskScore = 85;

    // 2 active strikes + 1 expired strike for ESTABLISHED_SELLER_ID
    store.strikes.push(
      {
        id: crypto.randomUUID(),
        userId: ESTABLISHED_SELLER_ID,
        listingId: LISTING_ESTABLISHED_ID,
        moderationActionId: null,
        reasonCode: 'SCAM_BAIT_PRICING',
        severity: 'STANDARD',
        expiresAt: new Date(NOW.getTime() + 30 * MS_PER_DAY),
        createdAt: new Date(NOW.getTime() - 5 * MS_PER_DAY),
      },
      {
        id: crypto.randomUUID(),
        userId: ESTABLISHED_SELLER_ID,
        listingId: LISTING_OTHER_ID,
        moderationActionId: null,
        reasonCode: 'SPAM_RELIST',
        severity: 'STANDARD',
        expiresAt: new Date(NOW.getTime() + 45 * MS_PER_DAY),
        createdAt: new Date(NOW.getTime() - 2 * MS_PER_DAY),
      },
      {
        id: crypto.randomUUID(),
        userId: ESTABLISHED_SELLER_ID,
        listingId: LISTING_OTHER_ID,
        moderationActionId: null,
        reasonCode: 'OLD_STRIKE',
        severity: 'STANDARD',
        expiresAt: new Date(NOW.getTime() - 10 * MS_PER_DAY), // expired!
        createdAt: new Date(NOW.getTime() - 70 * MS_PER_DAY),
      },
    );

    // 2 verified reports + 1 unverified report on LISTING_ESTABLISHED_ID
    store.reports.push(
      {
        id: crypto.randomUUID(),
        reporterId: REPORTER_1_ID,
        targetType: 'LISTING',
        targetId: LISTING_ESTABLISHED_ID,
        targetListingId: LISTING_ESTABLISHED_ID,
        targetUserId: null,
        targetMessageId: null,
        reason: 'SCAM',
        details: 'Verified report 1',
        status: 'OPEN',
        assignedToId: null,
        resolvedAt: null,
        version: 1,
        createdAt: new Date(NOW.getTime() - 1 * MS_PER_HOUR),
      },
      {
        id: crypto.randomUUID(),
        reporterId: REPORTER_2_ID,
        targetType: 'LISTING',
        targetId: LISTING_ESTABLISHED_ID,
        targetListingId: LISTING_ESTABLISHED_ID,
        targetUserId: null,
        targetMessageId: null,
        reason: 'OFFENSIVE',
        details: 'Verified report 2',
        status: 'IN_REVIEW',
        assignedToId: null,
        resolvedAt: null,
        version: 1,
        createdAt: new Date(NOW.getTime() - 2 * MS_PER_HOUR),
      },
      {
        id: crypto.randomUUID(),
        reporterId: UNVERIFIED_REPORTER_ID,
        targetType: 'LISTING',
        targetId: LISTING_ESTABLISHED_ID,
        targetListingId: LISTING_ESTABLISHED_ID,
        targetUserId: null,
        targetMessageId: null,
        reason: 'DUPLICATE',
        details: 'Unverified report',
        status: 'OPEN',
        assignedToId: null,
        resolvedAt: null,
        version: 1,
        createdAt: new Date(NOW.getTime() - 3 * MS_PER_HOUR),
      },
    );

    // Open appeal on a system auto-quarantine ModerationAction for LISTING_ESTABLISHED_ID
    const sysActionId = '50000000-0000-4000-8000-000000000001';
    store.moderationActions.set(sysActionId, {
      id: sysActionId,
      moderatorId: null,
      reportId: null,
      targetType: 'LISTING',
      targetId: LISTING_ESTABLISHED_ID,
      targetListingId: LISTING_ESTABLISHED_ID,
      targetUserId: null,
      targetMessageId: null,
      actionType: 'REJECT',
      reasonCode: 'AUTO_QUARANTINE_SEVERE_REPORTS',
      notes: 'Auto-suspended',
      createdAt: new Date(NOW.getTime() - 1 * MS_PER_HOUR),
    });
    store.appeals.set('60000000-0000-4000-8000-000000000001', {
      id: '60000000-0000-4000-8000-000000000001',
      moderationActionId: sysActionId,
      appellantId: ESTABLISHED_SELLER_ID,
      reviewerId: null,
      status: 'SUBMITTED',
      reasonText: 'This is a genuine personal phone with invoice.',
      evidenceMediaIds: [],
      decisionNote: null,
      decidedAt: null,
      version: 1,
      createdAt: NOW,
      updatedAt: NOW,
    });

    const app = await bootTestApp(store);

    const res = await app.inject({
      method: 'GET',
      url: '/v1/admin/moderation/queue?kind=PENDING_REVIEW',
      headers: { authorization: `Bearer ${await makeToken(MODERATOR_ID, 'MODERATOR')}` },
    });

    expect(res.statusCode).toBe(200);
    const items = res.json().data;
    expect(items).toHaveLength(1);
    expect(items[0].listing.id).toBe(LISTING_ESTABLISHED_ID);
    expect(items[0].seller.strikeCount60d).toBe(2);
    expect(items[0].openReportCount).toBe(3);
    expect(items[0].verifiedReportCount).toBe(2);
    expect(items[0].hasOpenAppeal).toBe(true);
  });

  it('allows listing owner to appeal system auto-quarantine (moderatorId: null) and any moderator to overturn it', async () => {
    const store = createModerationTestStore();
    const app = await bootTestApp(store);

    // Trigger system auto-quarantine via 1 severe report on brand-new unverified seller
    const reportRes = await app.inject({
      method: 'POST',
      url: '/v1/reports',
      headers: { authorization: `Bearer ${await makeToken(REPORTER_2_ID)}` },
      payload: {
        targetType: 'LISTING',
        targetId: LISTING_NEW_SELLER_ID,
        reason: 'SCAM',
        details: 'Looks suspicious',
      },
    });
    expect(reportRes.statusCode).toBe(201);
    const moderationActionId = reportRes.json().data.moderationActionId as string;
    expect(moderationActionId).toBeTruthy();
    expect(store.moderationActions.get(moderationActionId)?.moderatorId).toBeNull();
    expect(store.listings.get(LISTING_NEW_SELLER_ID)?.status).toBe('PENDING_REVIEW');

    // Listing owner appeals the system auto-quarantine
    const appealRes = await app.inject({
      method: 'POST',
      url: '/v1/me/appeals',
      headers: { authorization: `Bearer ${await makeToken(NEW_UNVERIFIED_SELLER_ID)}` },
      payload: {
        moderationActionId,
        reasonText: 'I have the original Apple Store receipt and box in Kochi.',
        evidenceMediaIds: [],
      },
    });
    expect(appealRes.statusCode).toBe(201);
    const appealBody = appealRes.json().data;
    expect(appealBody.moderationActionId).toBe(moderationActionId);
    expect(appealBody.originalModeratorId).toBe(SYSTEM_AUTO_MODERATOR_ID);
    expect(appealBody.status).toBe('SUBMITTED');

    // Admin list with excludeModeratorId still includes the system auto-quarantine appeal
    const listRes = await app.inject({
      method: 'GET',
      url: `/v1/admin/appeals?excludeModeratorId=${MODERATOR_ID}`,
      headers: { authorization: `Bearer ${await makeToken(MODERATOR_ID, 'MODERATOR')}` },
    });
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json().data.items).toHaveLength(1);
    expect(listRes.json().data.items[0].id).toBe(appealBody.id);

    // Moderator decides APPROVE_OVERTURN without tripping 4-eyes self-review block
    const decideRes = await app.inject({
      method: 'POST',
      url: `/v1/admin/appeals/${appealBody.id}/decide`,
      headers: { authorization: `Bearer ${await makeToken(MODERATOR_ID, 'MODERATOR')}` },
      payload: {
        decision: 'APPROVE_OVERTURN',
        reasonCode: 'FALSE_POSITIVE_CLEAR',
        decisionNote: 'Verified purchase invoice matches serial number.',
      },
    });
    expect(decideRes.statusCode).toBe(200);
    const decided = decideRes.json().data;
    expect(decided.status).toBe('OVERTURNED');
    expect(decided.reviewerId).toBe(MODERATOR_ID);

    // Listing is restored to ACTIVE!
    expect(store.listings.get(LISTING_NEW_SELLER_ID)?.status).toBe('ACTIVE');
  });
});
