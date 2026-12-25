import {
  BatchCreateListingDraftsRequestSchema,
  type BatchCreateListingDraftsResponse,
  BatchCreateListingDraftsResponseSchema,
  type BatchDraftCreatedItemDto,
  type BatchListingDraftItem,
  MAX_BATCH_LISTING_DRAFTS,
  MIN_PET_AGE_WEEKS,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import {
  DRAFT_TITLE_PLACEHOLDER,
  ListingService,
  type MachineContext,
  createPrismaListingRepository,
} from '@sellox/domain';
import { screenPetAndWildlifeListing } from '@sellox/intelligence';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { mapDomainErrorToApiError } from './service.js';

export interface BatchDraftRoutesOptions {
  readonly listingService?: ListingService;
  readonly now?: () => Date;
}

/**
 * Enforces `pets` mode welfare & Indian Wildlife (Protection) Act 1972 screening
 * (`P3-INT-01`, `P3-API-02`), rejecting protected wildlife, CITES Schedule I without permit,
 * animal fighting, `< 8 weeks` unweaned puppies/kittens, or `non_wildlife_declaration === false`
 * with HTTP `422`.
 */
export function assertPetAndWildlifeCompliant(params: {
  readonly categoryKey: string;
  readonly modeKey: string;
  readonly listingType?: BatchListingDraftItem['listingType'];
  readonly title?: string;
  readonly description?: string;
  readonly attributes?: Readonly<Record<string, unknown>>;
  readonly fieldPrefix?: string;
}): void {
  const prefix = params.fieldPrefix ? `${params.fieldPrefix}.` : '';
  const attrs = params.attributes ?? {};
  const isPetsCategory =
    params.modeKey === 'pets' || params.categoryKey.startsWith('pets.');

  if (isPetsCategory && attrs['non_wildlife_declaration'] === false) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      'Pets listings require non_wildlife_declaration to be true under the Indian Wildlife (Protection) Act, 1972.',
      {
        statusCode: 422,
        details: [
          {
            field: `${prefix}attributes.non_wildlife_declaration`,
            issue: 'non_wildlife_declaration_required',
            message:
              'You must confirm that this listing does not involve protected wildlife.',
          },
        ],
      },
    );
  }

  if (isPetsCategory && typeof attrs['age_weeks'] === 'number') {
    if (!Number.isFinite(attrs['age_weeks']) || attrs['age_weeks'] < MIN_PET_AGE_WEEKS) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        `Puppies and kittens must be at least ${MIN_PET_AGE_WEEKS} weeks old.`,
        {
          statusCode: 422,
          details: [
            {
              field: `${prefix}attributes.age_weeks`,
              issue: 'UNDERAGE_PET_UNWEANED',
              message: `Pet age_weeks must be >= ${MIN_PET_AGE_WEEKS} weeks`,
            },
          ],
        },
      );
    }
  }

  const screening = screenPetAndWildlifeListing({
    title: params.title ?? '',
    description: params.description ?? '',
    categoryKey: params.categoryKey,
    modeKey: params.modeKey,
    listingType: params.listingType ?? null,
    attributes: attrs,
  });

  if (!screening.allowed || screening.isBlocked || screening.isProhibited) {
    throw new ApiHttpError('VALIDATION_ERROR', screening.explanationEn, {
      statusCode: 422,
      localizedMessage: screening.explanationMl,
      details: [
        {
          field: `${prefix}categoryKey`,
          issue: screening.violationCategory,
          message: screening.explanationEn,
        },
      ],
    });
  }
}

function buildMachineContext(
  userId: string,
  role: MachineContext['actorRole'],
  now: Date,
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
    },
  };
}

export class BatchListingDraftService {
  private readonly prisma: PrismaClient;
  private readonly domainService: ListingService;
  private readonly fuzzSecret: string;
  private readonly getNow: () => Date;

  constructor(deps: {
    readonly prisma: PrismaClient;
    readonly fuzzSecret: string;
    readonly listingService?: ListingService;
    readonly now?: () => Date;
  }) {
    this.prisma = deps.prisma;
    this.fuzzSecret = deps.fuzzSecret;
    this.domainService =
      deps.listingService ??
      new ListingService({ repo: createPrismaListingRepository(deps.prisma) });
    this.getNow = deps.now ?? (() => new Date());
  }

  public async createBatchDrafts(
    userId: string,
    role: MachineContext['actorRole'],
    items: readonly BatchListingDraftItem[],
  ): Promise<BatchCreateListingDraftsResponse> {
    if (items.length === 0 || items.length > MAX_BATCH_LISTING_DRAFTS) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        `Batch draft creation requires between 1 and ${MAX_BATCH_LISTING_DRAFTS} items`,
      );
    }

    // 1. Pre-screen every item atomically before persisting any drafts so prohibited
    //    wildlife or `< 8 weeks` pet items fail the request cleanly with 422!
    for (let i = 0; i < items.length; i++) {
      const item = items[i]!;
      const modeKey = item.categoryKey.split('.')[0] ?? 'all';
      assertPetAndWildlifeCompliant({
        categoryKey: item.categoryKey,
        modeKey,
        listingType: item.listingType,
        ...(item.title !== undefined ? { title: item.title } : {}),
        ...(item.description !== undefined ? { description: item.description } : {}),
        attributes: item.attributes,
        fieldPrefix: `items[${i}]`,
      });
    }

    // 2. Cache locality lookups across the batch
    const localityIds = [
      ...new Set(
        items
          .map((item) => item.localityId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const localityMap = new Map<string, { nameEn: string; district: string }>();
    if (localityIds.length > 0) {
      const localities = await this.prisma.locality.findMany({
        where: { id: { in: localityIds } },
        select: { id: true, nameEn: true, district: true },
      });
      for (const loc of localities) {
        localityMap.set(loc.id, { nameEn: loc.nameEn, district: loc.district });
      }
    }

    const now = this.getNow();
    const ctx = buildMachineContext(userId, role, now);
    const created: BatchDraftCreatedItemDto[] = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i]!;
      const modeKey = item.categoryKey.split('.')[0] ?? 'all';
      const resolvedLoc = item.localityId
        ? localityMap.get(item.localityId)
        : undefined;
      const isKochiCoords =
        item.location.lat >= 9.75 &&
        item.location.lat <= 10.3 &&
        item.location.lng >= 76.1 &&
        item.location.lng <= 76.6;
      const isTvmCoords =
        item.location.lat >= 8.3 &&
        item.location.lat <= 8.85 &&
        item.location.lng >= 76.7 &&
        item.location.lng <= 77.2;
      const localityName =
        resolvedLoc?.nameEn ??
        (isKochiCoords
          ? 'Kochi'
          : isTvmCoords
            ? 'Thiruvananthapuram'
            : 'Selected Location');
      const district =
        resolvedLoc?.district ??
        (isKochiCoords
          ? 'Ernakulam'
          : isTvmCoords
            ? 'Thiruvananthapuram'
            : 'India');

      try {
        const res = await this.domainService.createDraft(
          {
            sellerId: userId,
            modeKey,
            categoryKey: item.categoryKey,
            localityId: item.localityId ?? null,
            localityName,
            district,
            listingType: item.categoryKey.startsWith('free.')
              ? 'GIVEAWAY'
              : item.listingType,
            title: item.title ?? DRAFT_TITLE_PLACEHOLDER,
            description: item.description ?? '',
            priceInr:
              item.listingType === 'GIVEAWAY' || item.categoryKey.startsWith('free.')
                ? 0
                : (item.priceInr ?? 0),
            negotiable: item.negotiable,
            openToExchange: item.openToExchange,
            condition: item.categoryKey.startsWith('real_estate.')
              ? null
              : (item.condition ?? null),
            attributes: item.attributes,
            exactLat: item.location.lat,
            exactLng: item.location.lng,
            locationPrecision: item.locationPrecision,
            fuzzSecret: this.fuzzSecret,
          },
          ctx,
        );

        created.push({
          index: i,
          clientRefId: item.clientRefId ?? null,
          listingId: res.listing.id,
          publicCode: res.listing.publicCode,
          categoryKey: item.categoryKey,
          status: 'DRAFT',
        });
      } catch (err) {
        mapDomainErrorToApiError(err);
      }
    }

    return BatchCreateListingDraftsResponseSchema.parse({
      createdCount: created.length,
      failedCount: 0,
      created,
      errors: [],
    });
  }
}

/**
 * Phase 3 Batch Listing Drafts (`P3-API-02`, `04 §2.5`):
 * - `POST /v1/listings/batch-draft` (capped `<= 50` items; screens `pets` & wildlife via `screenPetAndWildlifeListing`)
 */
const batchDraftRoutes: FastifyPluginAsync<BatchDraftRoutesOptions> = async (
  app: FastifyInstance,
  opts: BatchDraftRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new BatchListingDraftService({
    prisma: app.prisma,
    fuzzSecret: app.config.LOCATION_FUZZ_SECRET,
    ...(opts.listingService !== undefined
      ? { listingService: opts.listingService }
      : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  for (const batchUrl of ['/v1/listings/batch-draft', '/v1/listings/batch-drafts'] as const) {
    typed.route({
      method: 'POST',
      url: batchUrl,
      config: {
        rateLimit: 'RATE_WRITE',
        idempotency: true,
      },
      preHandler: [app.authenticate],
      schema: {
        tags: ['Listings'],
        summary: 'Batch-create up to 50 listing drafts with wildlife & underage pet policy screening',
        body: BatchCreateListingDraftsRequestSchema,
        response: {
          201: apiSuccessSchema(BatchCreateListingDraftsResponseSchema),
        },
      },
      handler: async (req, reply) => {
        reply.header('Cache-Control', 'no-store');
        if (!req.authUser) {
          throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
        }
        const data = await service.createBatchDrafts(
          req.authUser.userId,
          req.authUser.role,
          req.body.items,
        );
        return reply.code(201).send({
          data,
          meta: { requestId: req.requestId },
        });
      },
    });
  }
};

export default batchDraftRoutes;

