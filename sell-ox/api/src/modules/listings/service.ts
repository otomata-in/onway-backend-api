import { loadQualifiedAtDates } from '../referrals/service.js';
import {
  QUEUE_NAMES,
  buildListingCardSpecs,
  type CompareListingsResponse,
  type CreateListingDraftBody,
  type ListingCardDto,
  type ListingDetailDto,
  type ListingMediaDto,
  type ListingStatusChangeResponse,
  type ListingType,
  type MarkSoldBody,
  type ModeKey,
  ModeKeySchema,
  type PublishListingBody,
  type ReserveListingBody,
  type SimilarListingsResponse,
  toPricePerUnitDisplayDto,
  type UpdateListingBody,
} from '@sellox/contracts';
import {
  type BrowseListingRow,
  type ListingDetailRow,
  type PrismaClient,
  type PublicListingMediaItem,
  getListingDetail,
  getSimilarListings,
} from '@sellox/db';
import {
  DRAFT_TITLE_PLACEHOLDER,
  DomainError,
  ListingService,
  REFERRAL_REWARD_CONSTANTS,
  computeReferralQuota,
  createPrismaListingRepository,
  type MachineContext,
  type PersistedListingRecord,
} from '@sellox/domain';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { Broadcaster } from '../../realtime/broadcaster.js';
import { dispatchNotification } from '../notifications/dispatcher.js';
import { assertPetAndWildlifeCompliant } from './batchDraft.js';
import { buildCompareListingsResponse, parseCompareIds } from './compare.js';
import { formatShortPriceInr } from '../map/service.js';

export type GetListingDetailFn = typeof getListingDetail;
export type GetSimilarListingsFn = typeof getSimilarListings;

export interface ListingsApiServiceDeps {
  readonly prisma: PrismaClient;
  readonly listingService?: ListingService | undefined;
  readonly getDetail?: GetListingDetailFn | undefined;
  readonly getSimilar?: GetSimilarListingsFn | undefined;
  readonly fuzzSecret?: string | undefined;
  readonly broadcaster?: Pick<Broadcaster, 'notificationNew'> | null | undefined;
  readonly queues?: QueueRegistry | null | undefined;
  readonly logger?: { warn: (obj: unknown, msg?: string) => void } | null | undefined;
  readonly now?: (() => Date) | undefined;
}

export interface PriceHistoryPointDto {
  readonly id: string;
  readonly oldPriceInr: number;
  readonly newPriceInr: number;
  readonly source: string;
  readonly changedAt: string;
}

export function formatInrDisplay(priceInr: number, listingType: ListingType): string {
  if (listingType === 'GIVEAWAY' || priceInr <= 0) {
    return 'Free';
  }
  return `₹${new Intl.NumberFormat('en-IN').format(priceInr)}`;
}

export function mapMediaItemToDto(item: PublicListingMediaItem): ListingMediaDto {
  return {
    id: item.id,
    type: item.type,
    status: item.status,
    sortOrder: item.sortOrder,
    width: item.width,
    height: item.height,
    durationSec: item.durationS,
    blurHash: item.blurhash,
    takenInApp: item.takenInApp,
    variants: {
      thumb320: item.urlThumb,
      card720: item.urlCard,
      full1440: item.urlFull,
    },
  };
}

function resolveModeKey(raw: string): ModeKey {
  const parsed = ModeKeySchema.safeParse(raw);
  return parsed.success ? parsed.data : 'all';
}

/**
 * Projects a DB `BrowseListingRow` into a public `ListingCardDto`.
 * Guarantees zero private `location` or seller PII (`phone`, `email`, `riskScore`).
 */
export function mapBrowseRowToCardDto(row: BrowseListingRow): ListingCardDto {
  const thumbnail: ListingMediaDto | null = row.thumbnail
    ? mapMediaItemToDto(row.thumbnail)
    : null;

  return {
    id: row.id,
    publicCode: row.publicCode,
    modeKey: resolveModeKey(row.modeKey),
    categoryKey: row.categoryKey,
    listingType: row.listingType,
    status: row.status,
    title: row.title,
    price: {
      amountInr: row.priceInr,
      formatted: formatInrDisplay(row.priceInr, row.listingType),
      shortFormatted: formatShortPriceInr(row.priceInr, row.listingType),
      negotiable: row.negotiable,
      listingType: row.listingType,
      pricePerUnit: toPricePerUnitDisplayDto({
        categoryKey: row.categoryKey,
        modeKey: row.modeKey,
        listingType: row.listingType,
        priceInr: row.priceInr,
        attributes: row.attributes,
        boundaryAreaCent: row.boundaryAreaCent,
      }),
    },
    fairPriceVerdict: row.priceVerdict,
    condition: row.condition,
    openToExchange: row.openToExchange,
    thumbnail,
    mediaCount: row.mediaCount,
    cardSpecs: buildListingCardSpecs({
      categoryKey: row.categoryKey,
      modeKey: row.modeKey,
      listingType: row.listingType,
      attributes: row.attributes,
      boundaryAreaCent: row.boundaryAreaCent,
    }),
    localityName: row.localityName,
    district: row.district,
    publicPoint: {
      lat: row.publicLat,
      lng: row.publicLng,
    },
    locationPrecision: row.locationPrecision,
    hasBoundary: row.hasBoundary,
    ...(row.distanceMeters !== null && row.distanceMeters !== undefined
      ? { distanceMeters: Math.round(row.distanceMeters) }
      : {}),
    isPromoted: row.isPromoted,
    boostPlan: row.boostPlan,
    seller: {
      id: row.seller.id,
      displayName: row.seller.displayName,
      avatarUrl: row.seller.avatarUrl,
      verifications: [...row.seller.verifications],
      ratingAvg: row.seller.ratingAvg,
    },
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
  };
}

/**
 * Projects a DB `ListingDetailRow` into a public `ListingDetailDto`.
 * Strictly enforces `00 D-26`: NEVER projects private `location`, non-owner `APPROXIMATE`
 * boundary polygons, or seller PII (`phone`, `email`, raw `RiskSignal.details`/`riskScore`).
 * When `row.isOwner` is true (`viewerId === row.sellerId`), preserves the seller's own
 * `boundary` polygon so editing an `APPROXIMATE` listing restores its drawn plot boundary.
 */
export function mapDetailRowToDto(
  row: ListingDetailRow,
  viewerId?: string | null,
): ListingDetailDto {
  const media = row.media.map(mapMediaItemToDto);
  const thumbnail = media[0] ?? null;

  const isExact = row.locationPrecision === 'EXACT';
  const canViewBoundary = isExact || (Boolean(viewerId) && row.isOwner);
  const boundary =
    canViewBoundary && row.boundary
      ? {
          type: 'Polygon' as const,
          coordinates: row.boundary.coordinates.map((ring) =>
            ring.map(([lng, lat]) => [lng, lat] as [number, number]),
          ),
        }
      : null;

  return {
    id: row.id,
    publicCode: row.publicCode,
    modeKey: resolveModeKey(row.modeKey),
    categoryKey: row.categoryKey,
    listingType: row.listingType,
    status: row.status,
    title: row.title,
    description: row.description,
    schemaVersion: row.schemaVersion,
    attributes: { ...row.attributes },
    price: {
      amountInr: row.priceInr,
      formatted: formatInrDisplay(row.priceInr, row.listingType),
      shortFormatted: formatShortPriceInr(row.priceInr, row.listingType),
      negotiable: row.negotiable,
      listingType: row.listingType,
      pricePerUnit: toPricePerUnitDisplayDto({
        categoryKey: row.categoryKey,
        modeKey: row.modeKey,
        listingType: row.listingType,
        priceInr: row.priceInr,
        attributes: row.attributes,
        boundaryAreaCent: row.boundaryAreaCent,
      }),
    },
    fairPriceVerdict: row.priceVerdict,
    fairPriceBand: row.valuation
      ? {
          verdict: row.valuation.verdict,
          bandMinInr: row.valuation.p25Inr,
          bandMaxInr: row.valuation.p75Inr,
          medianInr: row.valuation.medianInr,
          deltaPct:
            row.valuation.medianInr && row.valuation.medianInr > 0
              ? Number(
                  (
                    ((row.priceInr - row.valuation.medianInr) /
                      row.valuation.medianInr) *
                    100
                  ).toFixed(1),
                )
              : null,
          comparableCount: row.valuation.sampleSize,
          radiusKm:
            row.valuation.radiusUsedM !== null
              ? Number((row.valuation.radiusUsedM / 1_000).toFixed(1))
              : 5,
          windowDays: 90,
          explanation:
            row.valuation.explanationEn ?? 'Computed from nearby comparable listings.',
        }
      : null,
    condition: row.condition,
    openToExchange: row.openToExchange,
    thumbnail,
    media,
    mediaCount: media.length,
    cardSpecs: buildListingCardSpecs({
      categoryKey: row.categoryKey,
      modeKey: row.modeKey,
      listingType: row.listingType,
      attributes: row.attributes,
      boundaryAreaCent: row.boundaryAreaCent,
    }),
    localityName: row.localityName,
    district: row.district,
    publicPoint: {
      lat: row.publicLat,
      lng: row.publicLng,
    },
    locationPrecision: row.locationPrecision,
    hasBoundary: row.hasBoundary,
    boundary,
    approxRadiusMeters: isExact ? null : 450,
    priceChangeCount: row.priceChangeCount,
    relistCount: row.relistCount,
    riskNotice:
      row.riskLevel !== 'LOW'
        ? { level: row.riskLevel, reasons: [] }
        : null,
    isPromoted: row.isPromoted,
    boostPlan: row.boostPlan,
    seller: {
      id: row.seller.id,
      displayName: row.seller.displayName,
      avatarUrl: row.seller.avatarUrl,
      verifications: [...row.seller.verifications],
      ratingAvg: row.seller.ratingAvg,
      ratingCount: row.seller.ratingCount,
      soldCount: row.seller.soldCount,
      activeListingCount: row.seller.activeListingCount,
      responseTimeMinutes:
        row.seller.responseTimeMedianS !== null
          ? Math.round(row.seller.responseTimeMedianS / 60)
          : null,
      memberSince: row.seller.memberSince.toISOString(),
      lastActiveAt: row.seller.lastActiveAt
        ? row.seller.lastActiveAt.toISOString()
        : null,
      isProSeller: row.seller.quotaTier === 'PRO',
    },
    stats: {
      views: row.viewsCount,
      saves: row.savesCount,
    },
    ...(viewerId
      ? {
          viewerContext: {
            isOwner: row.isOwner,
            isWatched: row.isWatched,
            conversationId: row.viewerConversationId,
            hasReported: row.viewerHasReported,
          },
        }
      : {}),
    version: row.version,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapDomainErrorToApiError(err: unknown): never {
  if (err instanceof ApiHttpError) {
    throw err;
  }
  if (err instanceof DomainError) {
    throw new ApiHttpError(err.code, err.message, {
      statusCode: err.httpStatus,
      ...(err.details ? { details: err.details } : {}),
    });
  }
  throw err;
}

function buildMachineContext(
  userId: string,
  role: MachineContext['actorRole'],
  now: Date,
  phoneVerified?: boolean,
): MachineContext {
  const effectiveRole = role ?? 'USER';
  return {
    now,
    actorId: userId,
    actorRole: effectiveRole,
    actor: {
      kind: effectiveRole,
      userId,
      role: effectiveRole,
      ...(phoneVerified !== undefined ? { phoneVerified } : {}),
    },
  };
}

export class ListingsApiService {
  private readonly prisma: PrismaClient;
  private readonly domainService: ListingService;
  private readonly getDetailFn: GetListingDetailFn;
  private readonly getSimilarFn: GetSimilarListingsFn;
  private readonly fuzzSecret: string | undefined;
  private readonly broadcaster: Pick<Broadcaster, 'notificationNew'> | null | undefined;
  private readonly queues: QueueRegistry | null | undefined;
  private readonly logger: { warn: (obj: unknown, msg?: string) => void } | null | undefined;
  private readonly now: () => Date;

  constructor(deps: ListingsApiServiceDeps) {
    this.prisma = deps.prisma;
    this.domainService =
      deps.listingService ??
      new ListingService({ repo: createPrismaListingRepository(deps.prisma) });
    this.getDetailFn = deps.getDetail ?? getListingDetail;
    this.getSimilarFn = deps.getSimilar ?? getSimilarListings;
    this.fuzzSecret = deps.fuzzSecret;
    this.broadcaster = deps.broadcaster;
    this.queues = deps.queues;
    this.logger = deps.logger;
    this.now = deps.now ?? (() => new Date());
  }

  private get notificationDeps() {
    return {
      prisma: this.prisma,
      ...(this.broadcaster !== undefined ? { broadcaster: this.broadcaster } : {}),
      ...(this.queues !== undefined ? { queues: this.queues } : {}),
      ...(this.logger !== undefined ? { logger: this.logger } : {}),
    };
  }

  public async getListingByIdOrCode(
    idOrCode: string,
    viewerId?: string | null,
  ): Promise<ListingDetailDto> {
    const row = await this.getDetailFn(
      idOrCode,
      {
        viewerId: viewerId ?? null,
        allowOwnerApproximateBoundary: Boolean(viewerId),
      },
      this.prisma,
    );
    if (!row) {
      throw new ApiHttpError('NOT_FOUND', `Listing "${idOrCode}" not found`);
    }
    return mapDetailRowToDto(row, viewerId);
  }

  /**
   * Resolves the locality for a pin pan-India:
   * - Explicit `localityId` when provided
   * - Otherwise an active gazetteer locality containing the point or within 40 km
   * - Otherwise returns `null` so unseeded Indian cities/towns cleanly use coordinate/India fallback
   *   instead of mislabeling distant pins as Thiruvananthapuram.
   */
  private async resolveLocality(
    location: { readonly lat: number; readonly lng: number },
    localityId?: string | null,
  ): Promise<{ localityId: string | null; localityName: string; district: string } | null> {
    if (localityId) {
      const loc = await this.prisma.locality.findUnique({
        where: { id: localityId },
        select: { id: true, nameEn: true, district: true },
      });
      return loc
        ? { localityId: loc.id, localityName: loc.nameEn, district: loc.district }
        : null;
    }
    if (typeof this.prisma.$queryRaw !== 'function') {
      return null;
    }
    const rows = await this.prisma
      .$queryRaw<
        Array<{ id: string; name_en: string; district: string; dist_m: number; inside: boolean }>
      >`
        SELECT
          id,
          name_en,
          district,
          (
            polygon IS NOT NULL
            AND ST_Contains(
              polygon::geometry,
              ST_SetSRID(ST_MakePoint(${location.lng}::double precision, ${location.lat}::double precision), 4326)
            )
          ) AS inside,
          ST_Distance(
            centroid,
            ST_SetSRID(ST_MakePoint(${location.lng}::double precision, ${location.lat}::double precision), 4326)::geography
          ) AS dist_m
        FROM public.localities
        WHERE is_service_active = true
        ORDER BY
          (CASE
            WHEN polygon IS NOT NULL
              AND ST_Contains(
                polygon::geometry,
                ST_SetSRID(ST_MakePoint(${location.lng}::double precision, ${location.lat}::double precision), 4326)
              )
            THEN 0
            ELSE 1
          END) ASC,
          dist_m ASC
        LIMIT 1
      `
      .catch(() => []);
    const nearest = rows[0];
    if (
      nearest &&
      typeof nearest.name_en === 'string' &&
      typeof nearest.district === 'string' &&
      (nearest.inside || Number(nearest.dist_m) <= 40_000)
    ) {
      return {
        localityId: nearest.id,
        localityName: nearest.name_en,
        district: nearest.district,
      };
    }
    return null;
  }

  /**
   * Screens the listing as it will look after `patch`. Drafts can start empty, so the pet and
   * wildlife rules must also run on edits and on publish, not only when the draft is created.
   */
  private async assertStoredListingCompliant(
    userId: string,
    listingId: string,
    patch: UpdateListingBody = {},
  ): Promise<void> {
    const stored = await this.prisma.listing.findUnique({
      where: { id: listingId },
      select: {
        sellerId: true,
        categoryKey: true,
        listingType: true,
        title: true,
        description: true,
        attributes: true,
      },
    });
    // Missing and foreign listings are reported by the domain service.
    if (!stored || stored.sellerId !== userId) {
      return;
    }
    const categoryKey = patch.categoryKey ?? stored.categoryKey;
    const storedAttributes =
      categoryKey === stored.categoryKey &&
      typeof stored.attributes === 'object' &&
      stored.attributes !== null &&
      !Array.isArray(stored.attributes)
        ? stored.attributes
        : {};
    assertPetAndWildlifeCompliant({
      categoryKey,
      modeKey: categoryKey.split('.')[0] ?? 'all',
      listingType: patch.listingType ?? stored.listingType,
      title: patch.title ?? stored.title,
      description: patch.description ?? stored.description,
      attributes: { ...storedAttributes, ...(patch.attributes ?? {}) },
    });
  }

  public async createDraft(
    userId: string,
    role: MachineContext['actorRole'],
    body: CreateListingDraftBody,
  ): Promise<ListingDetailDto | { id: string; publicCode: string; status: string; version: number; publicPoint: { lat: number; lng: number } }> {
    const modeKey = body.categoryKey.split('.')[0] ?? 'all';
    assertPetAndWildlifeCompliant({
      categoryKey: body.categoryKey,
      modeKey,
      listingType: body.listingType,
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      attributes: body.attributes,
    });
    const locality = await this.resolveLocality(body.location, body.localityId);

    let created: PersistedListingRecord;
    try {
      const res = await this.domainService.createDraft(
        {
          sellerId: userId,
          modeKey,
          categoryKey: body.categoryKey,
          localityId: locality?.localityId ?? body.localityId ?? null,
          localityName:
            locality?.localityName ??
            `India (${body.location.lat.toFixed(3)}, ${body.location.lng.toFixed(3)})`,
          district: locality?.district ?? 'India',
          listingType: body.listingType,
          title: body.title ?? DRAFT_TITLE_PLACEHOLDER,
          description: body.description ?? '',
          priceInr: body.listingType === 'GIVEAWAY' ? 0 : (body.priceInr ?? 0),
          negotiable: body.negotiable,
          openToExchange: body.openToExchange,
          condition: body.categoryKey.startsWith('real_estate.')
            ? null
            : (body.condition ?? null),
          attributes: body.attributes,
          exactLat: body.location.lat,
          exactLng: body.location.lng,
          locationPrecision: body.locationPrecision,
          ...(body.boundary !== undefined ? { boundary: body.boundary } : {}),
          ...(this.fuzzSecret ? { fuzzSecret: this.fuzzSecret } : {}),
        },
        buildMachineContext(userId, role, this.now()),
      );
      created = res.listing;
    } catch (err) {
      mapDomainErrorToApiError(err);
    }

    const detail = await this.getDetailFn(
      created.id,
      { viewerId: userId, allowOwnerApproximateBoundary: true },
      this.prisma,
    );
    if (detail) {
      return mapDetailRowToDto(detail, userId);
    }
    return {
      id: created.id,
      publicCode: created.publicCode,
      status: created.status,
      version: created.version,
      publicPoint: { lat: created.publicLat, lng: created.publicLng },
    };
  }

  public async updateListing(
    userId: string,
    role: MachineContext['actorRole'],
    listingId: string,
    body: UpdateListingBody,
  ): Promise<ListingDetailDto> {
    await this.assertStoredListingCompliant(userId, listingId, body);
    const before =
      body.priceInr !== undefined && typeof this.prisma.listing?.findUnique === 'function'
        ? await this.prisma.listing.findUnique({
            where: { id: listingId },
            select: {
              priceInr: true,
              status: true,
              title: true,
              sellerId: true,
              listingType: true,
            },
          })
        : null;
    const locality = body.location
      ? await this.resolveLocality(body.location, body.localityId)
      : null;
    try {
      await this.domainService.editListing(
        {
          listingId,
          ...(body.expectedVersion !== undefined
            ? { expectedVersion: body.expectedVersion }
            : {}),
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.listingType !== undefined ? { listingType: body.listingType } : {}),
          ...(body.categoryKey !== undefined ? { categoryKey: body.categoryKey } : {}),
          ...(body.priceInr !== undefined ? { priceInr: body.priceInr } : {}),
          ...(body.negotiable !== undefined ? { negotiable: body.negotiable } : {}),
          ...(body.openToExchange !== undefined
            ? { openToExchange: body.openToExchange }
            : {}),
          ...(body.condition !== undefined ? { condition: body.condition } : {}),
          ...(body.attributes !== undefined ? { attributes: body.attributes } : {}),
          ...(body.location !== undefined
            ? { exactLat: body.location.lat, exactLng: body.location.lng }
            : {}),
          ...(locality !== null ? { locality } : {}),
          ...(body.boundary !== undefined ? { boundary: body.boundary } : {}),
          ...(body.locationPrecision !== undefined
            ? { locationPrecision: body.locationPrecision }
            : {}),
          ...(this.fuzzSecret ? { fuzzSecret: this.fuzzSecret } : {}),
        },
        buildMachineContext(userId, role, this.now()),
      );
    } catch (err) {
      mapDomainErrorToApiError(err);
    }

    if (
      body.priceInr !== undefined &&
      before &&
      before.status === 'ACTIVE' &&
      body.priceInr < before.priceInr
    ) {
      const oldPriceInr = before.priceInr;
      const newPriceInr = body.priceInr;
      const effectiveType = body.listingType ?? before.listingType;
      const oldFormatted = formatInrDisplay(oldPriceInr, before.listingType);
      const newFormatted = formatInrDisplay(newPriceInr, effectiveType);
      const listingTitle = body.title ?? before.title;

      if (typeof this.prisma.watch?.findMany === 'function') {
        const watchers = await this.prisma.watch
          .findMany({
            where: { listingId, notifyOnPriceDrop: true },
            select: { userId: true },
          })
          .catch(() => []);

        await Promise.all(
          watchers
            .filter((w) => w.userId !== before.sellerId)
            .map((w) =>
              dispatchNotification(this.notificationDeps, {
                userId: w.userId,
                type: 'PRICE_DROP',
                titleEn: `Price dropped on "${listingTitle}"`,
                titleMl: `"${listingTitle}" വില കുറഞ്ഞു`,
                bodyEn: `Dropped from ${oldFormatted} to ${newFormatted}. Check it out before it's gone!`,
                bodyMl: `വില ${oldFormatted}-ൽ നിന്ന് ${newFormatted} ആയി കുറഞ്ഞു. വേഗം പരിശോധിക്കൂ!`,
                deepLink: `sellox://listing/${listingId}`,
                entityType: 'listing',
                entityId: listingId,
                data: { listingId, oldPriceInr, newPriceInr },
                dedupKey: `price_drop:${listingId}:${newPriceInr}`,
                templateVars: {
                  listingTitle,
                  oldPrice: oldFormatted,
                  newPrice: newFormatted,
                },
              }),
            ),
        );
      }

      if (this.queues) {
        await this.queues
          .enqueue(QUEUE_NAMES.ALERTS_MATCH, {
            listingId,
            event: 'PRICE_DROP',
            oldPriceInr,
            newPriceInr,
          })
          .catch((err) => {
            this.logger?.warn(
              { err, listingId },
              'Failed to enqueue alerts.match job on price drop',
            );
          });
      }
    }

    return this.getListingByIdOrCode(listingId, userId);
  }

  public async deleteListing(
    userId: string,
    role: MachineContext['actorRole'],
    listingId: string,
  ): Promise<ListingStatusChangeResponse> {
    try {
      const res = await this.domainService.removeListing(
        listingId,
        buildMachineContext(userId, role, this.now()),
      );
      return { id: res.listing.id, status: res.listing.status };
    } catch (err) {
      mapDomainErrorToApiError(err);
    }
  }

  public async publishListing(
    userId: string,
    role: MachineContext['actorRole'],
    listingId: string,
    body: PublishListingBody,
  ): Promise<ListingStatusChangeResponse> {
    await this.assertStoredListingCompliant(userId, listingId);
    try {
      const now = this.now();
      const [user, qualifiedReferralsCount] = await Promise.all([
        this.prisma.user.findUnique({
          where: { id: userId },
          select: {
            quotaTier: true,
            isDealer: true,
            phoneVerified: true,
            monthlyAdLimitBase: true,
            referralBonusAdsPerMonth: true,
            referralBonusAdsExpiresAt: true,
            referralBoostCreditsTotal: true,
            referralBoostCreditsUsed: true,
          },
        }),
        typeof this.prisma.referral?.count === 'function'
          ? this.prisma.referral.count({
              where: {
                referrerUserId: userId,
                status: 'QUALIFIED',
              },
            })
          : Promise.resolve(0),
      ]);

      const qualifiedAtDates = await loadQualifiedAtDates(this.prisma, userId);
      const computedQuota = computeReferralQuota(
        {
          ...(qualifiedAtDates !== undefined ? { qualifiedAtDates } : {}),
          qualifiedReferralsCount,
          ...(user?.quotaTier ? { quotaTier: user.quotaTier } : {}),
          ...(user?.isDealer !== undefined ? { isDealer: user.isDealer } : {}),
          monthlyAdLimitBase:
            user?.monthlyAdLimitBase ??
            REFERRAL_REWARD_CONSTANTS.BASELINE_FREE_MONTHLY_ADS,
          referralBonusAdsPerMonth: user?.referralBonusAdsPerMonth ?? 0,
          referralBonusAdsExpiresAt: user?.referralBonusAdsExpiresAt ?? null,
          referralBoostCreditsTotal: user?.referralBoostCreditsTotal ?? 0,
          referralBoostCreditsUsed: user?.referralBoostCreditsUsed ?? 0,
        },
        now,
      );

      const res = await this.domainService.publishListing(
        {
          listingId,
          ...(body.expectedVersion !== undefined
            ? { expectedVersion: body.expectedVersion }
            : {}),
          ...(user?.quotaTier ? { quotaTier: user.quotaTier } : {}),
          activeListingsLimit: computedQuota.effectiveMonthlyAdsLimit,
        },
        buildMachineContext(userId, role, now, user?.phoneVerified ?? false),
      );
      if (res.listing.status === 'ACTIVE' && this.queues) {
        await this.queues
          .enqueue(QUEUE_NAMES.ALERTS_MATCH, {
            listingId: res.listing.id,
            event: 'NEW_ACTIVE',
          })
          .catch((err) => {
            this.logger?.warn(
              { err, listingId: res.listing.id },
              'Failed to enqueue alerts.match job on publish',
            );
          });
      }
      return { id: res.listing.id, status: res.listing.status };
    } catch (err) {
      mapDomainErrorToApiError(err);
    }
  }

  public async markSold(
    userId: string,
    role: MachineContext['actorRole'],
    listingId: string,
    body: MarkSoldBody,
  ): Promise<ListingStatusChangeResponse> {
    try {
      const res = await this.domainService.markSold(
        listingId,
        buildMachineContext(userId, role, this.now()),
        {
          ...(body.buyerConversationId !== undefined
            ? { buyerConversationId: body.buyerConversationId }
            : {}),
          ...(body.expectedVersion !== undefined
            ? { expectedVersion: body.expectedVersion }
            : {}),
        },
      );

      if (typeof this.prisma.watch?.findMany === 'function') {
        const watchers = await this.prisma.watch
          .findMany({
            where: { listingId },
            select: { userId: true },
          })
          .catch(() => []);

        const sellerId = res.listing.sellerId ?? userId;
        const listingTitle = res.listing.title || 'Listing';
        await Promise.all(
          watchers
            .filter((w) => w.userId !== sellerId)
            .map((w) =>
              dispatchNotification(this.notificationDeps, {
                userId: w.userId,
                type: 'LISTING_SOLD_WATCHED',
                titleEn: `Watched listing sold: "${listingTitle}"`,
                titleMl: `നിങ്ങൾ ശ്രദ്ധിച്ചിരുന്ന പരസ്യം വിറ്റുപോയി: "${listingTitle}"`,
                bodyEn: `"${listingTitle}" has been marked as sold. Browse similar items nearby.`,
                bodyMl: `"${listingTitle}" വിറ്റുപോയി. സമീപത്തുള്ള സമാനമായ പരസ്യങ്ങൾ പരിശോധിക്കൂ.`,
                deepLink: `sellox://listing/${listingId}`,
                entityType: 'listing',
                entityId: listingId,
                data: { listingId },
                dedupKey: `sold_watched:${listingId}`,
                templateVars: { listingTitle },
              }),
            ),
        );
      }

      return { id: res.listing.id, status: res.listing.status };
    } catch (err) {
      mapDomainErrorToApiError(err);
    }
  }

  public async reserveListing(
    userId: string,
    role: MachineContext['actorRole'],
    listingId: string,
    body: ReserveListingBody,
  ): Promise<ListingStatusChangeResponse> {
    try {
      const res = await this.domainService.reserveListing(
        listingId,
        buildMachineContext(userId, role, this.now()),
        {
          hours: body.hours,
          ...(body.expectedVersion !== undefined
            ? { expectedVersion: body.expectedVersion }
            : {}),
        },
      );
      return { id: res.listing.id, status: res.listing.status };
    } catch (err) {
      mapDomainErrorToApiError(err);
    }
  }

  public async renewListing(
    userId: string,
    role: MachineContext['actorRole'],
    listingId: string,
  ): Promise<ListingStatusChangeResponse> {
    try {
      const ctx = buildMachineContext(userId, role, this.now());
      const current = await this.prisma.listing.findUnique({
        where: { id: listingId },
        select: { status: true },
      });
      const res =
        current?.status === 'PAUSED'
          ? await this.domainService.resumeListing(listingId, ctx)
          : await this.domainService.renewListing(listingId, ctx);
      return { id: res.listing.id, status: res.listing.status };
    } catch (err) {
      mapDomainErrorToApiError(err);
    }
  }

  public async releaseReservation(
    userId: string,
    role: MachineContext['actorRole'],
    listingId: string,
  ): Promise<ListingStatusChangeResponse> {
    try {
      const res = await this.domainService.releaseReservation(
        listingId,
        buildMachineContext(userId, role, this.now()),
      );
      return { id: res.listing.id, status: res.listing.status };
    } catch (err) {
      mapDomainErrorToApiError(err);
    }
  }

  /**
   * Duplicates (or relists) a listing as a new DRAFT owned by the caller, copying
   * its plot boundary and photos so the copy is ready to review and publish.
   */
  public async duplicateListing(
    userId: string,
    role: MachineContext['actorRole'],
    listingId: string,
  ): Promise<{ id: string; publicCode: string; status: string }> {
    let created: PersistedListingRecord;
    try {
      const res = await this.domainService.duplicateAsDraft(
        {
          sourceListingId: listingId,
          ...(this.fuzzSecret ? { fuzzSecret: this.fuzzSecret } : {}),
        },
        buildMachineContext(userId, role, this.now()),
      );
      created = res.listing;
    } catch (err) {
      mapDomainErrorToApiError(err);
    }

    await this.prisma.$executeRaw`
      UPDATE public.listings
      SET boundary = (SELECT boundary FROM public.listings WHERE id = ${listingId}::uuid)
      WHERE id = ${created.id}::uuid
        AND (SELECT boundary FROM public.listings WHERE id = ${listingId}::uuid) IS NOT NULL`;

    const media = await this.prisma.listingMedia.findMany({
      where: { listingId, status: 'READY' },
      orderBy: { sortOrder: 'asc' },
    });
    if (media.length > 0) {
      await this.prisma.listingMedia.createMany({
        data: media.map((m, idx) => ({
          listingId: created.id,
          type: m.type,
          status: m.status,
          sortOrder: idx,
          objectKeyRaw: m.objectKeyRaw,
          urlThumb: m.urlThumb,
          urlCard: m.urlCard,
          urlFull: m.urlFull,
          mimeType: m.mimeType,
          sizeBytes: m.sizeBytes,
          width: m.width,
          height: m.height,
          durationS: m.durationS,
          takenInApp: m.takenInApp,
          capturedAt: m.capturedAt,
          blurhash: m.blurhash,
        })),
      });
    }
    return { id: created.id, publicCode: created.publicCode, status: created.status };
  }

  public async pauseListing(
    userId: string,
    role: MachineContext['actorRole'],
    listingId: string,
  ): Promise<ListingStatusChangeResponse> {
    try {
      const res = await this.domainService.pauseListing(
        listingId,
        buildMachineContext(userId, role, this.now()),
      );
      return { id: res.listing.id, status: res.listing.status };
    } catch (err) {
      mapDomainErrorToApiError(err);
    }
  }

  public async getSimilar(
    listingId: string,
    limit: number,
    viewerId?: string | null,
  ): Promise<SimilarListingsResponse> {
    const res = await this.getSimilarFn(
      {
        listingId,
        limit,
        viewerId: viewerId ?? null,
      },
      this.prisma,
    );

    return {
      similar: res.similar.map(mapBrowseRowToCardDto),
      cheaperNearby: res.cheaperNearby.map(mapBrowseRowToCardDto),
    };
  }

  public async getPriceHistory(listingId: string): Promise<PriceHistoryPointDto[]> {
    const exists = await this.prisma.listing.findUnique({
      where: { id: listingId },
      select: { id: true, status: true },
    });
    if (!exists) {
      throw new ApiHttpError('NOT_FOUND', `Listing "${listingId}" not found`);
    }

    const rows = await this.prisma.listingPriceHistory.findMany({
      where: { listingId },
      orderBy: { changedAt: 'desc' },
      take: 100,
      select: {
        id: true,
        oldPriceInr: true,
        newPriceInr: true,
        source: true,
        changedAt: true,
      },
    });

    return rows.map((row) => ({
      id: row.id,
      oldPriceInr: row.oldPriceInr,
      newPriceInr: row.newPriceInr,
      source: row.source,
      changedAt: row.changedAt.toISOString(),
    }));
  }

  public async compareListings(
    rawIds: string,
    viewerId?: string | null,
  ): Promise<CompareListingsResponse> {
    const ids = parseCompareIds(rawIds);
    const details: ListingDetailDto[] = [];

    for (const idOrCode of ids) {
      const row = await this.getDetailFn(
        idOrCode,
        { viewerId: viewerId ?? null, allowOwnerApproximateBoundary: false },
        this.prisma,
      );
      if (row) {
        details.push(mapDetailRowToDto(row, viewerId));
      }
    }

    return buildCompareListingsResponse(details);
  }
}
