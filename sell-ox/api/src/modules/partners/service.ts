import crypto from 'node:crypto';
import {
  INSPECTED_BADGE_LABEL,
  PartnerService,
  PARTNER_DEFAULT_SLA_HOURS,
  type ListingInspectionBadgeRecord,
  type MachineContext,
  type PartnerListingContext,
  type PartnerOrderSnapshot,
  type PartnerOrderStatus,
  type PartnerRepository,
  type PartnerTx,
  type PartnerWebhookEventRecord,
} from '@sellox/domain';
import {
  PartnerBookingDtoSchema,
  PartnerInspectionReportSummaryDtoSchema,
  PartnerQuoteDtoSchema,
  type CreatePartnerBookingRequest,
  type PartnerBookingDto,
  type PartnerBookingStatus,
  type PartnerInspectionReportSummaryDto,
  type PartnerQuoteDto,
  type PartnerQuoteRequest,
  type PartnerQuotesResponse,
  type PartnerServiceLocation,
  type PartnerSlaSummaryDto,
  type PartnerType,
  type PartnerWebhookAckResponse,
  type PartnerWebhookEventDto,
} from '@sellox/contracts';
import { ModeKeySchema, type ListingStatus, type UserRole } from '@sellox/contracts/core';
import {
  Prisma,
  normalizePublicCode,
  type PartnerBooking,
  type PrismaClient,
} from '@sellox/db';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { mapDomainErrorToApiError } from '../listings/service.js';
import type { RedisLike } from '../../plugins/redis.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EARTH_RADIUS_KM = 6_371.0088;
const GST_RATE = 0.18;

interface PartnerProviderCatalogEntry {
  readonly partnerId: string;
  readonly partnerName: string;
  readonly partnerType: PartnerType;
  readonly promisedResponseMinutes: number;
  readonly promisedCompletionHours: number;
}

export const PARTNER_PROVIDER_CATALOG: Readonly<
  Record<PartnerType, PartnerProviderCatalogEntry>
> = Object.freeze({
  MOVERS: Object.freeze({
    partnerId: 'porter-kerala',
    partnerName: 'Porter Hyperlocal Movers',
    partnerType: 'MOVERS',
    promisedResponseMinutes: 30,
    promisedCompletionHours: PARTNER_DEFAULT_SLA_HOURS.MOVERS,
  }),
  VEHICLE_INSPECTION: Object.freeze({
    partnerId: 'sellox-auto-inspect',
    partnerName: 'Sell-Ox Certified Vehicle Inspection',
    partnerType: 'VEHICLE_INSPECTION',
    promisedResponseMinutes: 60,
    promisedCompletionHours: PARTNER_DEFAULT_SLA_HOURS.VEHICLE_INSPECTION,
  }),
  PROPERTY_LEGAL_CHECK: Object.freeze({
    partnerId: 'kerala-rera-legal',
    partnerName: 'Kerala Property Title & EC Check',
    partnerType: 'PROPERTY_LEGAL_CHECK',
    promisedResponseMinutes: 120,
    promisedCompletionHours: PARTNER_DEFAULT_SLA_HOURS.PROPERTY_LEGAL_CHECK,
  }),
});

export const ListingInspectionStatusDtoSchema = z.object({
  listingId: z.string().uuid(),
  isInspected: z.boolean(),
  badgeLabel: z.literal(INSPECTED_BADGE_LABEL).nullable(),
  bookingId: z.string().uuid().nullable(),
  partnerId: z.string().nullable(),
  partnerName: z.string().nullable(),
  partnerType: z.enum(['VEHICLE_INSPECTION', 'PROPERTY_LEGAL_CHECK']).nullable(),
  status: z
    .enum([
      'QUOTE_ISSUED',
      'BOOKING_REQUESTED',
      'CONFIRMED',
      'ASSIGNED',
      'IN_PROGRESS',
      'COMPLETED',
      'CANCELLED',
      'SLA_BREACHED',
    ])
    .nullable(),
  inspectionReport: PartnerInspectionReportSummaryDtoSchema.nullable(),
  inspectedAt: z.string().datetime().nullable(),
});
export type ListingInspectionStatusDto = z.infer<
  typeof ListingInspectionStatusDtoSchema
>;

interface StoredPartnerBookingMeta {
  sellerId: string;
  conversationId: string | null;
  partnerName: string;
  baseAmountInr: number;
  taxAmountInr: number;
  totalAmountInr: number;
  estimatedDistanceKm: number | null;
  quoteExpiresAt: string;
  scheduledAt: string | null;
  slaBreachedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  contractStatus: PartnerBookingStatus;
  slaSummary: PartnerSlaSummaryDto | null;
  inspectionPassed: boolean | null;
  inspectionReportUrl: string | null;
  inspectionSummary: string | null;
  inspectionReport: PartnerInspectionReportSummaryDto | null;
  processedWebhookEventIds: string[];
  lastWebhookEventId: string | null;
  version: number;
}

/**
 * Computes hex-encoded HMAC-SHA256 digest over raw partner webhook payload bytes.
 */
export function computePartnerWebhookSignature(
  rawPayload: string | Buffer,
  secret: string,
): string {
  return crypto.createHmac('sha256', secret).update(rawPayload).digest('hex');
}

function timingSafeHexEquals(providedRaw: string, expectedHex: string): boolean {
  const normalized = providedRaw.trim().replace(/^sha256=/i, '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(normalized)) {
    return false;
  }
  const actualBuf = Buffer.from(normalized, 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.byteLength !== expectedBuf.byteLength) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

/**
 * Constant-time HMAC-SHA256 verification for inbound partner webhooks (`P4-API-02`).
 * - When an explicit signature header (`X-SellOx-Partner-Signature`, `X-Partner-Signature`,
 *   or `X-Webhook-Signature`) is provided, strictly verifies that header against `rawBody`.
 * - When no signature header is provided, verifies `body.signature` against canonical JSON
 *   of the body omitting `signature`.
 */
export function verifyPartnerWebhookSignature(input: {
  readonly rawBody: string | Buffer;
  readonly headerSignature: string | string[] | undefined;
  readonly secret: string | undefined;
}): boolean {
  const { rawBody, headerSignature, secret } = input;
  if (!secret || secret.length === 0) {
    return false;
  }

  const rawBuf = Buffer.isBuffer(rawBody)
    ? rawBody
    : Buffer.from(rawBody, 'utf8');
  if (rawBuf.byteLength === 0) {
    return false;
  }

  const headerVal = Array.isArray(headerSignature)
    ? headerSignature[0]
    : headerSignature;

  if (typeof headerVal === 'string' && headerVal.trim().length > 0) {
    const expectedRawSig = computePartnerWebhookSignature(rawBuf, secret);
    return timingSafeHexEquals(headerVal, expectedRawSig);
  }

  // Fallback when signature is supplied solely inside `body.signature`
  try {
    const parsed = JSON.parse(rawBuf.toString('utf8')) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.signature !== 'string') {
      return false;
    }
    const { signature, ...unsignedPayload } = parsed;
    const expectedUnsignedSig = computePartnerWebhookSignature(
      JSON.stringify(unsignedPayload),
      secret,
    );
    return timingSafeHexEquals(signature, expectedUnsignedSig);
  } catch {
    return false;
  }
}

function haversineDistanceKm(
  a?: PartnerServiceLocation,
  b?: PartnerServiceLocation,
): number | null {
  if (!a?.point || !b?.point) {
    return null;
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.point.lat - a.point.lat);
  const dLng = toRad(b.point.lng - a.point.lng);
  const lat1 = toRad(a.point.lat);
  const lat2 = toRad(b.point.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const km = 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
  return Math.max(1, Number(km.toFixed(1)));
}

function countFloorsWithoutLift(
  pickup?: PartnerServiceLocation,
  dropoff?: PartnerServiceLocation,
): number {
  let floors = 0;
  if (pickup && pickup.floorNumber && !pickup.hasServiceLift) {
    floors += pickup.floorNumber;
  }
  if (dropoff && dropoff.floorNumber && !dropoff.hasServiceLift) {
    floors += dropoff.floorNumber;
  }
  return floors;
}

function mapDomainStatusToContract(
  domainStatus: PartnerOrderStatus,
  override?: PartnerBookingStatus,
): PartnerBookingStatus {
  if (domainStatus === 'QUOTED') return 'QUOTE_ISSUED';
  if (domainStatus === 'BOOKED') {
    if (
      override === 'BOOKING_REQUESTED' ||
      override === 'CONFIRMED' ||
      override === 'ASSIGNED'
    ) {
      return override;
    }
    return 'CONFIRMED';
  }
  if (domainStatus === 'IN_PROGRESS') return 'IN_PROGRESS';
  if (domainStatus === 'COMPLETED') return 'COMPLETED';
  if (domainStatus === 'SLA_BREACHED') return 'SLA_BREACHED';
  return 'CANCELLED';
}

function mapRowStatusToDomain(rawStatus: string): PartnerOrderStatus {
  switch (rawStatus) {
    case 'QUOTED':
    case 'QUOTE_ISSUED':
      return 'QUOTED';
    case 'BOOKED':
    case 'REQUESTED':
    case 'BOOKING_REQUESTED':
    case 'CONFIRMED':
    case 'ASSIGNED':
      return 'BOOKED';
    case 'IN_PROGRESS':
      return 'IN_PROGRESS';
    case 'COMPLETED':
      return 'COMPLETED';
    case 'SLA_BREACHED':
      return 'SLA_BREACHED';
    case 'CANCELLED':
      return 'CANCELLED';
    default:
      return 'BOOKED';
  }
}

function readBookingMeta(row: PartnerBooking): StoredPartnerBookingMeta {
  const raw =
    row.reportSummaryJson &&
    typeof row.reportSummaryJson === 'object' &&
    !Array.isArray(row.reportSummaryJson)
      ? (row.reportSummaryJson as Record<string, unknown>)
      : {};

  const partnerType = row.partnerType as PartnerType;
  const catalog = PARTNER_PROVIDER_CATALOG[partnerType];
  const totalAmountInr =
    typeof raw.totalAmountInr === 'number'
      ? raw.totalAmountInr
      : (row.quotedAmountInr ?? 1_500);
  const baseAmountInr =
    typeof raw.baseAmountInr === 'number' ? raw.baseAmountInr : totalAmountInr;
  const taxAmountInr =
    typeof raw.taxAmountInr === 'number'
      ? raw.taxAmountInr
      : Math.max(0, totalAmountInr - baseAmountInr);

  const parsedReport = raw.inspectionReport
    ? PartnerInspectionReportSummaryDtoSchema.safeParse(raw.inspectionReport)
    : null;

  return {
    sellerId: typeof raw.sellerId === 'string' ? raw.sellerId : row.requesterUserId,
    conversationId:
      typeof raw.conversationId === 'string' ? raw.conversationId : null,
    partnerName:
      typeof raw.partnerName === 'string' ? raw.partnerName : catalog.partnerName,
    baseAmountInr,
    taxAmountInr,
    totalAmountInr,
    estimatedDistanceKm:
      typeof raw.estimatedDistanceKm === 'number' ? raw.estimatedDistanceKm : null,
    quoteExpiresAt:
      typeof raw.quoteExpiresAt === 'string'
        ? raw.quoteExpiresAt
        : new Date(row.createdAt.getTime() + 60 * 60_000).toISOString(),
    scheduledAt: typeof raw.scheduledAt === 'string' ? raw.scheduledAt : null,
    slaBreachedAt: typeof raw.slaBreachedAt === 'string' ? raw.slaBreachedAt : null,
    completedAt: typeof raw.completedAt === 'string' ? raw.completedAt : null,
    cancelledAt: typeof raw.cancelledAt === 'string' ? raw.cancelledAt : null,
    cancellationReason:
      typeof raw.cancellationReason === 'string' ? raw.cancellationReason : null,
    contractStatus:
      typeof raw.contractStatus === 'string'
        ? (raw.contractStatus as PartnerBookingStatus)
        : mapDomainStatusToContract(mapRowStatusToDomain(row.status)),
    slaSummary:
      raw.slaSummary && typeof raw.slaSummary === 'object'
        ? (raw.slaSummary as PartnerSlaSummaryDto)
        : null,
    inspectionPassed:
      typeof raw.inspectionPassed === 'boolean' ? raw.inspectionPassed : null,
    inspectionReportUrl:
      typeof raw.inspectionReportUrl === 'string' ? raw.inspectionReportUrl : null,
    inspectionSummary:
      typeof raw.inspectionSummary === 'string' ? raw.inspectionSummary : null,
    inspectionReport: parsedReport?.success ? parsedReport.data : null,
    processedWebhookEventIds: Array.isArray(raw.processedWebhookEventIds)
      ? raw.processedWebhookEventIds.filter(
          (x): x is string => typeof x === 'string',
        )
      : [],
    lastWebhookEventId:
      typeof raw.lastWebhookEventId === 'string' ? raw.lastWebhookEventId : null,
    version: typeof raw.version === 'number' && raw.version >= 1 ? raw.version : 1,
  };
}

function toSnapshot(row: PartnerBooking): PartnerOrderSnapshot {
  const meta = readBookingMeta(row);
  return {
    id: row.id,
    listingId: row.listingId,
    conversationId: meta.conversationId,
    requesterId: row.requesterUserId,
    sellerId: meta.sellerId,
    partnerType: row.partnerType as PartnerType,
    partnerProviderKey: row.providerCode,
    externalOrderId: row.providerBookingRef,
    status: mapRowStatusToDomain(row.status),
    quotedPriceInr: row.quotedAmountInr ?? meta.totalAmountInr,
    quoteExpiresAt: new Date(meta.quoteExpiresAt),
    scheduledAt: meta.scheduledAt ? new Date(meta.scheduledAt) : null,
    slaDueAt: row.slaDueAt,
    slaBreachedAt: meta.slaBreachedAt ? new Date(meta.slaBreachedAt) : null,
    completedAt: meta.completedAt ? new Date(meta.completedAt) : null,
    cancelledAt: meta.cancelledAt ? new Date(meta.cancelledAt) : null,
    cancellationReason: meta.cancellationReason,
    inspectionPassed: meta.inspectionPassed,
    inspectionReportUrl: meta.inspectionReportUrl,
    inspectionSummary: meta.inspectionSummary,
    inspectionBadgeIssued: row.inspectionBadgeIssued,
    processedWebhookEventIds: Object.freeze([...meta.processedWebhookEventIds]),
    lastWebhookEventId: meta.lastWebhookEventId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    version: meta.version,
  };
}

function webhookEventRedisKey(webhookEventId: string): string {
  return `partner:wh_evt:${webhookEventId}`;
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

export interface PartnersApiServiceDeps {
  readonly prisma: PrismaClient;
  readonly redis: RedisLike;
  readonly partnerService?: PartnerService;
  readonly now?: () => Date;
}

export class PartnersApiService {
  private readonly prisma: PrismaClient;
  private readonly redis: RedisLike;
  private readonly partnerService: PartnerService;
  private readonly getNow: () => Date;

  // Transient per-transaction auxiliary state written alongside domain snapshots
  private readonly pendingMetaOverrides = new Map<
    string,
    Partial<StoredPartnerBookingMeta>
  >();

  constructor(deps: PartnersApiServiceDeps) {
    this.prisma = deps.prisma;
    this.redis = deps.redis;
    this.getNow = deps.now ?? (() => new Date());
    this.partnerService =
      deps.partnerService ??
      new PartnerService({
        repo: this.createPrismaRepository(),
      });
  }

  private createPrismaRepository(): PartnerRepository {
    return {
      runInTransaction: async <T>(fn: (tx: PartnerTx) => Promise<T>): Promise<T> => {
        return this.prisma.$transaction(async (prismaTx) => {
          const txAdapter: PartnerTx = {
            findListingById: async (
              listingId: string,
            ): Promise<PartnerListingContext | null> => {
              const listing = await prismaTx.listing.findFirst({
                where: { id: listingId, deletedAt: null },
                select: {
                  id: true,
                  sellerId: true,
                  status: true,
                  modeKey: true,
                  categoryKey: true,
                },
              });
              if (!listing) {
                return null;
              }
              const parsedMode = ModeKeySchema.safeParse(listing.modeKey);
              return {
                id: listing.id,
                sellerId: listing.sellerId,
                status: listing.status as ListingStatus,
                ...(parsedMode.success ? { modeKey: parsedMode.data } : {}),
                categoryKey: listing.categoryKey,
              };
            },

            findOrderForUpdate: async (
              orderId: string,
            ): Promise<PartnerOrderSnapshot | null> => {
              await prismaTx.$queryRaw(
                Prisma.sql`SELECT id FROM public.partner_bookings WHERE id = ${orderId}::uuid FOR UPDATE`,
              );
              const row = await prismaTx.partnerBooking.findUnique({
                where: { id: orderId },
              });
              return row ? toSnapshot(row) : null;
            },

            findOverdueOrders: async (
              now: Date,
              limit: number,
            ): Promise<readonly PartnerOrderSnapshot[]> => {
              const rows = await prismaTx.partnerBooking.findMany({
                where: {
                  status: {
                    in: ['BOOKED', 'CONFIRMED', 'ASSIGNED', 'IN_PROGRESS'],
                  },
                  slaDueAt: { lte: now },
                },
                orderBy: { slaDueAt: 'asc' },
                take: limit,
              });
              return rows.map(toSnapshot);
            },

            findProcessedWebhookEvent: async (
              webhookEventId: string,
            ): Promise<PartnerWebhookEventRecord | null> => {
              const cached = await this.redis.get(webhookEventRedisKey(webhookEventId));
              if (cached) {
                try {
                  const parsed = JSON.parse(cached) as {
                    webhookEventId: string;
                    orderId: string;
                    status: PartnerOrderStatus;
                    processedAt: string;
                  };
                  return {
                    webhookEventId: parsed.webhookEventId,
                    orderId: parsed.orderId,
                    status: parsed.status,
                    processedAt: new Date(parsed.processedAt),
                  };
                } catch {
                  // Fall through to DB lookup
                }
              }

              const dbMatches = await prismaTx.$queryRaw<
                Array<{ id: string; status: string; updated_at: Date }>
              >(Prisma.sql`
                SELECT id, status, updated_at
                FROM public.partner_bookings
                WHERE COALESCE(report_summary_json -> 'processedWebhookEventIds', '[]'::jsonb) ? ${webhookEventId}
                LIMIT 1
              `);
              const hit = dbMatches[0];
              if (!hit) {
                return null;
              }
              return {
                webhookEventId,
                orderId: hit.id,
                status: mapRowStatusToDomain(hit.status),
                processedAt: hit.updated_at,
              };
            },

            recordWebhookEvent: async (
              record: PartnerWebhookEventRecord,
            ): Promise<void> => {
              await this.redis.set(
                webhookEventRedisKey(record.webhookEventId),
                JSON.stringify({
                  webhookEventId: record.webhookEventId,
                  orderId: record.orderId,
                  status: record.status,
                  processedAt: record.processedAt.toISOString(),
                }),
                'EX',
                7 * 86_400,
              );
            },

            createOrder: async (
              snapshot: PartnerOrderSnapshot,
            ): Promise<PartnerOrderSnapshot> => {
              const override = this.pendingMetaOverrides.get(snapshot.id) ?? {};
              const catalog = PARTNER_PROVIDER_CATALOG[snapshot.partnerType];
              const meta: StoredPartnerBookingMeta = {
                sellerId: snapshot.sellerId,
                conversationId: snapshot.conversationId,
                partnerName: override.partnerName ?? catalog.partnerName,
                baseAmountInr: override.baseAmountInr ?? snapshot.quotedPriceInr,
                taxAmountInr: override.taxAmountInr ?? 0,
                totalAmountInr: override.totalAmountInr ?? snapshot.quotedPriceInr,
                estimatedDistanceKm: override.estimatedDistanceKm ?? null,
                quoteExpiresAt: snapshot.quoteExpiresAt.toISOString(),
                scheduledAt: snapshot.scheduledAt
                  ? snapshot.scheduledAt.toISOString()
                  : null,
                slaBreachedAt: null,
                completedAt: null,
                cancelledAt: null,
                cancellationReason: null,
                contractStatus: 'QUOTE_ISSUED',
                slaSummary: override.slaSummary ?? null,
                inspectionPassed: null,
                inspectionReportUrl: null,
                inspectionSummary: null,
                inspectionReport: null,
                processedWebhookEventIds: [...snapshot.processedWebhookEventIds],
                lastWebhookEventId: snapshot.lastWebhookEventId,
                version: snapshot.version,
              };

              const created = await prismaTx.partnerBooking.create({
                data: {
                  id: snapshot.id,
                  listingId: snapshot.listingId,
                  requesterUserId: snapshot.requesterId,
                  partnerType: snapshot.partnerType,
                  providerCode: snapshot.partnerProviderKey,
                  providerBookingRef: snapshot.externalOrderId,
                  status: snapshot.status,
                  quotedAmountInr: snapshot.quotedPriceInr,
                  slaDueAt: snapshot.slaDueAt,
                  inspectionBadgeIssued: snapshot.inspectionBadgeIssued,
                  reportSummaryJson: meta as unknown as Prisma.InputJsonValue,
                },
              });

              return toSnapshot(created);
            },

            updateOrderWithCas: async (
              orderId: string,
              expectedVersion: number,
              next: PartnerOrderSnapshot,
            ): Promise<PartnerOrderSnapshot | null> => {
              const currentRow = await prismaTx.partnerBooking.findUnique({
                where: { id: orderId },
              });
              if (!currentRow) {
                return null;
              }
              const currentMeta = readBookingMeta(currentRow);
              if (currentMeta.version !== expectedVersion) {
                return null;
              }

              const override = this.pendingMetaOverrides.get(orderId) ?? {};
              const mergedEventIds = Array.from(
                new Set([
                  ...currentMeta.processedWebhookEventIds,
                  ...next.processedWebhookEventIds,
                  ...(override.processedWebhookEventIds ?? []),
                ]),
              );

              const nextMeta: StoredPartnerBookingMeta = {
                ...currentMeta,
                conversationId:
                  override.conversationId !== undefined
                    ? override.conversationId
                    : (next.conversationId ?? currentMeta.conversationId),
                scheduledAt: next.scheduledAt
                  ? next.scheduledAt.toISOString()
                  : currentMeta.scheduledAt,
                slaBreachedAt: next.slaBreachedAt
                  ? next.slaBreachedAt.toISOString()
                  : currentMeta.slaBreachedAt,
                completedAt: next.completedAt
                  ? next.completedAt.toISOString()
                  : currentMeta.completedAt,
                cancelledAt: next.cancelledAt
                  ? next.cancelledAt.toISOString()
                  : currentMeta.cancelledAt,
                cancellationReason:
                  next.cancellationReason ?? currentMeta.cancellationReason,
                contractStatus: mapDomainStatusToContract(
                  next.status,
                  override.contractStatus,
                ),
                slaSummary:
                  override.slaSummary !== undefined
                    ? override.slaSummary
                    : currentMeta.slaSummary,
                inspectionPassed: next.inspectionPassed,
                inspectionReportUrl: next.inspectionReportUrl,
                inspectionSummary: next.inspectionSummary,
                inspectionReport:
                  override.inspectionReport !== undefined
                    ? override.inspectionReport
                    : currentMeta.inspectionReport,
                processedWebhookEventIds: mergedEventIds,
                lastWebhookEventId:
                  next.lastWebhookEventId ?? currentMeta.lastWebhookEventId,
                version: next.version,
              };

              const updated = await prismaTx.partnerBooking.update({
                where: { id: orderId },
                data: {
                  providerBookingRef: next.externalOrderId,
                  status: next.status,
                  quotedAmountInr: next.quotedPriceInr,
                  slaDueAt: next.slaDueAt,
                  inspectionBadgeIssued: next.inspectionBadgeIssued,
                  reportSummaryJson: nextMeta as unknown as Prisma.InputJsonValue,
                },
              });

              return toSnapshot(updated);
            },

            issueListingInspectionBadge: async (
              record: ListingInspectionBadgeRecord,
            ): Promise<void> => {
              await prismaTx.partnerBooking.update({
                where: { id: record.orderId },
                data: { inspectionBadgeIssued: true },
              });
            },
          };

          return fn(txAdapter);
        });
      },
    };
  }

  private buildSlaSummary(
    partnerType: PartnerType,
    slaDueAt: Date,
    status: PartnerSlaSummaryDto['status'] = 'ON_TRACK',
    extra?: {
      readonly respondedAt?: string | null;
      readonly completedAt?: string | null;
      readonly breachReason?: string | null;
    },
  ): PartnerSlaSummaryDto {
    const catalog = PARTNER_PROVIDER_CATALOG[partnerType];
    return {
      promisedResponseMinutes: catalog.promisedResponseMinutes,
      promisedCompletionHours: catalog.promisedCompletionHours,
      slaDueAt: slaDueAt.toISOString(),
      respondedAt: extra?.respondedAt ?? null,
      completedAt: extra?.completedAt ?? null,
      status,
      ...(extra?.breachReason ? { breachReason: extra.breachReason } : {}),
    };
  }

  public async requestQuotes(
    requesterUserId: string,
    role: UserRole,
    body: PartnerQuoteRequest,
    requestId?: string,
  ): Promise<PartnerQuotesResponse> {
    const now = this.getNow();
    const catalog = PARTNER_PROVIDER_CATALOG[body.partnerType];
    const distanceKm =
      body.partnerType === 'MOVERS'
        ? (haversineDistanceKm(body.pickupLocation, body.dropoffLocation) ?? 8)
        : null;
    const floorsWithoutLift =
      body.partnerType === 'MOVERS'
        ? countFloorsWithoutLift(body.pickupLocation, body.dropoffLocation)
        : 0;

    const breakdown = this.partnerService.getQuoteBreakdown({
      partnerType: body.partnerType,
      ...(distanceKm !== null ? { distanceKm } : {}),
      ...(floorsWithoutLift > 0 ? { floorsWithoutLift } : {}),
    });

    const baseAmountInr = breakdown.totalPriceInr;
    const taxAmountInr = Math.round(baseAmountInr * GST_RATE);
    const totalAmountInr = baseAmountInr + taxAmountInr;

    const preferredDate = new Date(body.preferredDate);
    const slaAnchor =
      preferredDate.getTime() > now.getTime() ? preferredDate : now;
    const slaDueAt = new Date(
      slaAnchor.getTime() + catalog.promisedCompletionHours * 3_600_000,
    );
    const slaSummary = this.buildSlaSummary(body.partnerType, slaDueAt, 'ON_TRACK');

    const quoteId = crypto.randomUUID();
    this.pendingMetaOverrides.set(quoteId, {
      partnerName: catalog.partnerName,
      baseAmountInr,
      taxAmountInr,
      totalAmountInr,
      estimatedDistanceKm: distanceKm,
      slaSummary,
    });

    try {
      const created = await this.partnerService.createQuote(
        {
          id: quoteId,
          listingId: body.listingId,
          requesterId: requesterUserId,
          partnerType: body.partnerType,
          partnerProviderKey: catalog.partnerId,
          ...(distanceKm !== null ? { distanceKm } : {}),
          ...(floorsWithoutLift > 0 ? { floorsWithoutLift } : {}),
          quotedPriceInr: totalAmountInr,
        },
        buildUserContext(requesterUserId, role, now, requestId),
      );

      const quoteDto: PartnerQuoteDto = PartnerQuoteDtoSchema.parse({
        quoteId: created.order.id,
        partnerId: catalog.partnerId,
        partnerName: catalog.partnerName,
        partnerType: body.partnerType,
        listingId: body.listingId,
        baseAmountInr,
        taxAmountInr,
        totalAmountInr,
        currency: 'INR',
        estimatedDistanceKm: distanceKm,
        sla: slaSummary,
        validUntil: created.order.quoteExpiresAt.toISOString(),
        createdAt: created.order.createdAt.toISOString(),
      });

      return { quotes: [quoteDto] };
    } catch (err) {
      mapDomainErrorToApiError(err);
    } finally {
      this.pendingMetaOverrides.delete(quoteId);
    }
  }

  public async createBooking(
    requesterUserId: string,
    role: UserRole,
    body: CreatePartnerBookingRequest,
    requestId?: string,
  ): Promise<PartnerBookingDto> {
    const now = this.getNow();
    const existingRow = await this.prisma.partnerBooking.findUnique({
      where: { id: body.quoteId },
    });
    if (!existingRow) {
      throw new ApiHttpError('NOT_FOUND', `Partner quote '${body.quoteId}' not found`);
    }
    if (existingRow.listingId !== body.listingId) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        'listingId does not match the quoted listing',
      );
    }

    const scheduledDate = new Date(body.scheduledAt);
    const effectiveScheduled =
      scheduledDate.getTime() < now.getTime()
        ? new Date(now.getTime() + 60_000)
        : scheduledDate;
    const partnerType = existingRow.partnerType as PartnerType;
    const catalog = PARTNER_PROVIDER_CATALOG[partnerType];
    const slaDueAt = new Date(
      effectiveScheduled.getTime() + catalog.promisedCompletionHours * 3_600_000,
    );
    const slaSummary = this.buildSlaSummary(partnerType, slaDueAt, 'ON_TRACK');
    const externalReference = `pbk_${body.quoteId.replace(/-/g, '').slice(0, 12)}`;

    this.pendingMetaOverrides.set(body.quoteId, {
      ...(body.conversationId !== undefined
        ? { conversationId: body.conversationId }
        : {}),
      contractStatus: 'CONFIRMED',
      slaSummary,
    });

    try {
      await this.partnerService.bookOrder(
        {
          orderId: body.quoteId,
          scheduledAt: effectiveScheduled,
          slaDueAt,
          externalOrderId: externalReference,
        },
        buildUserContext(requesterUserId, role, now, requestId),
      );

      const updatedRow = await this.prisma.partnerBooking.findUniqueOrThrow({
        where: { id: body.quoteId },
      });
      return this.mapRowToBookingDto(updatedRow);
    } catch (err) {
      mapDomainErrorToApiError(err);
    } finally {
      this.pendingMetaOverrides.delete(body.quoteId);
    }
  }

  private mapRowToBookingDto(row: PartnerBooking): PartnerBookingDto {
    const meta = readBookingMeta(row);
    const partnerType = row.partnerType as PartnerType;
    const catalog = PARTNER_PROVIDER_CATALOG[partnerType];
    const domainStatus = mapRowStatusToDomain(row.status);
    const slaDueAt =
      row.slaDueAt ??
      new Date(
        row.createdAt.getTime() + catalog.promisedCompletionHours * 3_600_000,
      );

    const sla: PartnerSlaSummaryDto =
      meta.slaSummary ??
      this.buildSlaSummary(
        partnerType,
        slaDueAt,
        domainStatus === 'SLA_BREACHED'
          ? 'BREACHED'
          : domainStatus === 'COMPLETED'
            ? 'MET'
            : 'ON_TRACK',
        domainStatus === 'SLA_BREACHED'
          ? { breachReason: 'Partner completion exceeded SLA due timestamp' }
          : {},
      );

    return PartnerBookingDtoSchema.parse({
      id: row.id,
      quoteId: row.id,
      partnerId: row.providerCode,
      partnerName: meta.partnerName,
      partnerType,
      listingId: row.listingId,
      conversationId: meta.conversationId,
      requestedByUserId: row.requesterUserId,
      status: mapDomainStatusToContract(domainStatus, meta.contractStatus),
      totalAmountInr: row.quotedAmountInr ?? meta.totalAmountInr,
      currency: 'INR',
      scheduledAt: meta.scheduledAt ?? row.createdAt.toISOString(),
      externalReference: row.providerBookingRef,
      sla,
      ...(partnerType !== 'MOVERS'
        ? { inspectionReport: meta.inspectionReport }
        : {}),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    });
  }

  public async processWebhook(
    evt: PartnerWebhookEventDto,
    requestId?: string,
  ): Promise<PartnerWebhookAckResponse> {
    const now = this.getNow();

    // Fast-path idempotency check
    const alreadyCached = await this.redis.get(webhookEventRedisKey(evt.eventId));
    if (alreadyCached) {
      return {
        received: true,
        eventId: evt.eventId,
        processedAt: now.toISOString(),
      };
    }

    const row = await this.prisma.partnerBooking.findUnique({
      where: { id: evt.bookingId },
    });
    if (!row) {
      throw new ApiHttpError(
        'NOT_FOUND',
        `Partner booking '${evt.bookingId}' not found`,
      );
    }

    if (row.partnerType !== evt.partnerType) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        `Webhook partnerType '${evt.partnerType}' does not match booking partnerType '${row.partnerType}'`,
      );
    }

    const currentMeta = readBookingMeta(row);
    if (currentMeta.processedWebhookEventIds.includes(evt.eventId)) {
      return {
        received: true,
        eventId: evt.eventId,
        processedAt: now.toISOString(),
      };
    }

    const currentDomainStatus = mapRowStatusToDomain(row.status);
    const ctx: MachineContext = {
      now,
      ...(requestId !== undefined ? { requestId } : {}),
      actor: { kind: 'SYSTEM_WORKER' },
    };

    try {
      if (
        evt.eventType === 'partner.booking.confirmed' ||
        evt.eventType === 'partner.agent.assigned'
      ) {
        const nextMeta: StoredPartnerBookingMeta = {
          ...currentMeta,
          contractStatus: evt.bookingStatus,
          slaSummary: evt.sla,
          processedWebhookEventIds: [
            ...currentMeta.processedWebhookEventIds,
            evt.eventId,
          ],
          lastWebhookEventId: evt.eventId,
        };
        await this.prisma.partnerBooking.update({
          where: { id: row.id },
          data: {
            providerBookingRef: evt.externalReference ?? row.providerBookingRef,
            slaDueAt: new Date(evt.sla.slaDueAt),
            reportSummaryJson: nextMeta as unknown as Prisma.InputJsonValue,
          },
        });
        await this.redis.set(
          webhookEventRedisKey(evt.eventId),
          JSON.stringify({
            webhookEventId: evt.eventId,
            orderId: row.id,
            status: currentDomainStatus,
            processedAt: now.toISOString(),
          }),
          'EX',
          7 * 86_400,
        );
      } else if (evt.eventType === 'partner.sla.breached') {
        const dueDate = new Date(evt.sla.slaDueAt);
        if (row.slaDueAt === null || row.slaDueAt.getTime() > now.getTime()) {
          await this.prisma.partnerBooking.update({
            where: { id: row.id },
            data: {
              slaDueAt:
                dueDate.getTime() <= now.getTime()
                  ? dueDate
                  : new Date(now.getTime() - 1_000),
            },
          });
        }
        this.pendingMetaOverrides.set(row.id, {
          contractStatus: 'SLA_BREACHED',
          slaSummary: evt.sla,
          processedWebhookEventIds: [evt.eventId],
        });
        await this.partnerService.detectSlaBreaches({ limit: 50 }, ctx);
        await this.redis.set(
          webhookEventRedisKey(evt.eventId),
          JSON.stringify({
            webhookEventId: evt.eventId,
            orderId: row.id,
            status: 'SLA_BREACHED',
            processedAt: now.toISOString(),
          }),
          'EX',
          7 * 86_400,
        );
      } else if (evt.eventType === 'partner.booking.cancelled') {
        this.pendingMetaOverrides.set(row.id, {
          contractStatus: 'CANCELLED',
          slaSummary: evt.sla,
        });
        await this.partnerService.syncWebhookStatus(
          {
            orderId: row.id,
            webhookEventId: evt.eventId,
            status: 'CANCELLED',
            ...(evt.externalReference !== undefined
              ? { externalOrderId: evt.externalReference }
              : {}),
            cancellationReason: evt.sla.breachReason ?? 'Cancelled via partner webhook',
          },
          ctx,
        );
      } else if (
        evt.eventType === 'partner.service.started' &&
        evt.bookingStatus !== 'COMPLETED'
      ) {
        this.pendingMetaOverrides.set(row.id, {
          contractStatus: 'IN_PROGRESS',
          slaSummary: evt.sla,
          ...(evt.inspectionReport !== undefined
            ? { inspectionReport: evt.inspectionReport ?? null }
            : {}),
        });
        await this.partnerService.syncWebhookStatus(
          {
            orderId: row.id,
            webhookEventId: evt.eventId,
            status: 'IN_PROGRESS',
            ...(evt.externalReference !== undefined
              ? { externalOrderId: evt.externalReference }
              : {}),
          },
          ctx,
        );
      } else {
        // `partner.inspection.report_ready` or `partner.booking.completed`
        if (currentDomainStatus === 'QUOTED') {
          await this.partnerService.bookOrder(
            {
              orderId: row.id,
              slaDueAt: new Date(
                Math.max(
                  now.getTime() + 3_600_000,
                  new Date(evt.sla.slaDueAt).getTime(),
                ),
              ),
              ...(evt.externalReference !== undefined
                ? { externalOrderId: evt.externalReference }
                : {}),
            },
            buildUserContext(row.requesterUserId, 'USER', now, requestId),
          );
        }

        const refreshed = await this.prisma.partnerBooking.findUniqueOrThrow({
          where: { id: row.id },
        });
        if (mapRowStatusToDomain(refreshed.status) === 'BOOKED') {
          await this.partnerService.syncWebhookStatus(
            {
              orderId: row.id,
              webhookEventId: `${evt.eventId}:auto_start`,
              status: 'IN_PROGRESS',
              ...(evt.externalReference !== undefined
                ? { externalOrderId: evt.externalReference }
                : {}),
            },
            ctx,
          );
        }

        const isInspection =
          evt.partnerType === 'VEHICLE_INSPECTION' ||
          evt.partnerType === 'PROPERTY_LEGAL_CHECK';
        const report = evt.inspectionReport ?? null;
        const passed = isInspection
          ? Boolean(
              report &&
                (report.verdict === 'PASS' ||
                  report.verdict === 'PASS_WITH_ADVISORIES') &&
                report.badgeEligible,
            )
          : undefined;

        this.pendingMetaOverrides.set(row.id, {
          contractStatus: 'COMPLETED',
          slaSummary: evt.sla,
          inspectionReport: report,
        });

        await this.partnerService.syncWebhookStatus(
          {
            orderId: row.id,
            webhookEventId: evt.eventId,
            status: 'COMPLETED',
            ...(evt.externalReference !== undefined
              ? { externalOrderId: evt.externalReference }
              : {}),
            ...(passed !== undefined ? { passed } : {}),
            ...(isInspection
              ? {
                  inspection: {
                    passed: Boolean(passed),
                    reportUrl: report?.reportUrl ?? null,
                    summary: report?.highlights.join('; ') ?? null,
                  },
                }
              : {}),
          },
          ctx,
        );
      }

      return {
        received: true,
        eventId: evt.eventId,
        processedAt: now.toISOString(),
      };
    } catch (err) {
      mapDomainErrorToApiError(err);
    } finally {
      this.pendingMetaOverrides.delete(row.id);
    }
  }

  public async getListingInspectionStatus(
    idOrPublicCode: string,
  ): Promise<ListingInspectionStatusDto> {
    const trimmed = idOrPublicCode.trim();
    const isUuid = UUID_REGEX.test(trimmed);
    const normalizedCode = isUuid ? null : normalizePublicCode(trimmed);
    if (!isUuid && !normalizedCode) {
      throw new ApiHttpError(
        'NOT_FOUND',
        `Listing '${idOrPublicCode}' was not found`,
      );
    }

    const listing = await this.prisma.listing.findFirst({
      where: {
        ...(isUuid ? { id: trimmed } : { publicCode: normalizedCode! }),
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!listing) {
      throw new ApiHttpError(
        'NOT_FOUND',
        `Listing '${idOrPublicCode}' was not found`,
      );
    }

    const bookings = await this.prisma.partnerBooking.findMany({
      where: {
        listingId: listing.id,
        partnerType: { in: ['VEHICLE_INSPECTION', 'PROPERTY_LEGAL_CHECK'] },
      },
      orderBy: [{ inspectionBadgeIssued: 'desc' }, { updatedAt: 'desc' }],
      take: 5,
    });

    const primary =
      bookings.find((b) => b.inspectionBadgeIssued) ??
      bookings.find((b) => mapRowStatusToDomain(b.status) === 'COMPLETED') ??
      bookings[0] ??
      null;

    if (!primary) {
      return {
        listingId: listing.id,
        isInspected: false,
        badgeLabel: null,
        bookingId: null,
        partnerId: null,
        partnerName: null,
        partnerType: null,
        status: null,
        inspectionReport: null,
        inspectedAt: null,
      };
    }

    const meta = readBookingMeta(primary);
    const domainStatus = mapRowStatusToDomain(primary.status);
    const isInspected = Boolean(primary.inspectionBadgeIssued);

    return ListingInspectionStatusDtoSchema.parse({
      listingId: listing.id,
      isInspected,
      badgeLabel: isInspected ? INSPECTED_BADGE_LABEL : null,
      bookingId: primary.id,
      partnerId: primary.providerCode,
      partnerName: meta.partnerName,
      partnerType: primary.partnerType as
        | 'VEHICLE_INSPECTION'
        | 'PROPERTY_LEGAL_CHECK',
      status: mapDomainStatusToContract(domainStatus, meta.contractStatus),
      inspectionReport: meta.inspectionReport,
      inspectedAt:
        meta.inspectionReport?.inspectedAt ??
        meta.completedAt ??
        (isInspected ? primary.updatedAt.toISOString() : null),
    });
  }
}

