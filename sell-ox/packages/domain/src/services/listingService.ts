import type {
  BoostPlan,
  CategorySchemaDto,
  ItemCondition,
  Language,
  ListingStatus,
  ListingType,
  LocationPrecision,
  QuotaTier,
  RiskLevel,
} from '@sellox/contracts';
import { Prisma, type PrismaClient } from '@sellox/db';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';
import {
  assertHasReadyPhotoForPublish,
  assertHasTitleForPublish,
  assertListingAttributesMatchSchema,
  isRealEstateListing,
} from '../guards/listingGuards.js';
import {
  createListingDraft,
  transitionListing,
  type ListingCommand,
  type ListingSideEffect,
  type ListingSnapshot,
} from '../machines/listingMachine.js';
import type { MachineContext } from '../machines/types.js';

const SQFT_PER_CENT = 435.6;
const SQFT_PER_ACRE = 43_560;
const SQFT_PER_SQM = 10.7639104167;
const MS_PER_DAY = 86_400_000;

/**
 * Computes canonical `area_sqft_normalized` from real-estate JSONB attributes (`03 §7.3`, `P1-DOM-02`).
 * Returns `null` when no supported area measurement is present.
 */
export function computeNormalizedAreaSqft(
  attributes: Readonly<Record<string, unknown>>,
): number | null {
  const num = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;

  const directSqft =
    num(attributes.built_up_sqft) ??
    num(attributes.carpet_sqft) ??
    num(attributes.area_sqft) ??
    num(attributes.areaSqft) ??
    num(attributes.built_up_area_sqft) ??
    num(attributes.carpet_area_sqft);
  if (directSqft !== null) {
    return Number(directSqft.toFixed(2));
  }

  const areaCent =
    num(attributes.area_cent) ??
    num(attributes.areaCent) ??
    num(attributes.plot_area_cents) ??
    num(attributes.plot_area_cent) ??
    num(attributes.cents);
  if (areaCent !== null) {
    return Number((areaCent * SQFT_PER_CENT).toFixed(2));
  }

  const areaAcre = num(attributes.area_acre) ?? num(attributes.areaAcre) ?? num(attributes.acres);
  if (areaAcre !== null) {
    return Number((areaAcre * SQFT_PER_ACRE).toFixed(2));
  }

  const areaSqm = num(attributes.area_sqm) ?? num(attributes.areaSqm);
  if (areaSqm !== null) {
    return Number((areaSqm * SQFT_PER_SQM).toFixed(2));
  }

  const genericArea = num(attributes.area_value) ?? num(attributes.area);
  const rawUnit =
    typeof attributes.area_unit === 'string'
      ? attributes.area_unit.trim().toLowerCase()
      : typeof attributes.areaUnit === 'string'
        ? attributes.areaUnit.trim().toLowerCase()
        : null;
  if (genericArea !== null && rawUnit !== null) {
    if (rawUnit === 'sqft' || rawUnit === 'sq_ft' || rawUnit === 'sq.ft') {
      return Number(genericArea.toFixed(2));
    }
    if (rawUnit === 'cent' || rawUnit === 'cents') {
      return Number((genericArea * SQFT_PER_CENT).toFixed(2));
    }
    if (rawUnit === 'acre' || rawUnit === 'acres') {
      return Number((genericArea * SQFT_PER_ACRE).toFixed(2));
    }
    if (rawUnit === 'sqm' || rawUnit === 'sq_m' || rawUnit === 'sq.m') {
      return Number((genericArea * SQFT_PER_SQM).toFixed(2));
    }
  }

  return null;
}

export interface PersistedListingRecord extends ListingSnapshot {
  readonly publicCode: string;
  readonly categoryId: string;
  readonly localityId: string | null;
  readonly localityName: string;
  readonly district: string;
  readonly language: Language;
  readonly openToExchange: boolean;
  readonly relistCount: number;
  readonly previousListingId: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface ListingMediaRecord {
  readonly id: string;
  readonly listingId: string;
  readonly status: 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED' | 'REJECTED';
  readonly type: 'IMAGE' | 'VIDEO';
}

export interface CategoryLookupRecord {
  readonly id: string;
  readonly key: string;
  readonly modeKey: string;
  readonly schema: CategorySchemaDto;
}

export interface ListingServiceResult {
  readonly listing: PersistedListingRecord;
  readonly events: readonly DomainEvent[];
  readonly effects: readonly ListingSideEffect[];
}

/** GeoJSON plot outline in `[lng, lat]` order. */
export interface ListingBoundaryGeoJson {
  readonly type: 'Polygon';
  readonly coordinates: readonly (readonly (readonly [number, number])[])[];
}

export interface CreateListingServiceInput {
  readonly id?: string;
  readonly publicCode?: string;
  readonly sellerId: string;
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly localityId?: string | null;
  readonly localityName: string;
  readonly district: string;
  readonly listingType: ListingType;
  readonly title: string;
  readonly description: string;
  readonly language?: Language;
  readonly priceInr: number;
  readonly negotiable?: boolean;
  readonly openToExchange?: boolean;
  readonly condition: ItemCondition | null;
  readonly attributes?: Readonly<Record<string, unknown>>;
  readonly exactLat: number;
  readonly exactLng: number;
  readonly locationPrecision?: LocationPrecision;
  readonly fuzzSecret?: string;
  readonly previousListingId?: string | null;
  /** Plot outline; only stored for `real_estate` listings. */
  readonly boundary?: ListingBoundaryGeoJson | null;
}

export interface EditListingServiceInput {
  readonly listingId: string;
  readonly expectedVersion?: number;
  readonly title?: string;
  readonly description?: string;
  readonly listingType?: ListingType;
  readonly categoryKey?: string;
  readonly priceInr?: number;
  readonly negotiable?: boolean;
  readonly openToExchange?: boolean;
  readonly condition?: ItemCondition | null;
  readonly attributes?: Readonly<Record<string, unknown>>;
  readonly exactLat?: number;
  readonly exactLng?: number;
  readonly locationPrecision?: LocationPrecision;
  readonly fuzzSecret?: string;
  readonly prohibitedPrecheckHit?: boolean;
  /** Locality resolved from the new pin; send together with `exactLat` / `exactLng`. */
  readonly locality?: {
    readonly localityId: string | null;
    readonly localityName: string;
    readonly district: string;
  };
  /** `null` clears the stored outline; omitted leaves it unchanged. */
  readonly boundary?: ListingBoundaryGeoJson | null;
}

export interface PublishListingServiceInput {
  readonly listingId: string;
  readonly expectedVersion?: number;
  readonly quotaTier?: QuotaTier;
  /** Optional custom monthly & concurrent active listing limit (5 free, up to 255 with referrals, 200 for dealers). */
  readonly activeListingsLimit?: number;
  readonly requiresMandatoryReview?: boolean;
  readonly prePublishRiskScore?: number;
}

export interface DuplicateDraftServiceInput {
  readonly sourceListingId: string;
  readonly newId?: string;
  readonly newPublicCode?: string;
  readonly titleOverride?: string;
  readonly priceOverrideInr?: number;
  readonly fuzzSecret?: string;
}

export interface DeleteMediaServiceInput {
  readonly listingId: string;
  readonly mediaId: string;
  readonly expectedVersion?: number;
}

/**
 * Transactional repository contract for `ListingService`.
 * Implemented by `createPrismaListingRepository` for production Postgres/Prisma
 * and cleanly mockable by in-memory fakes in unit tests.
 */
export interface ListingTx {
  findCategoryByKey(categoryKey: string): Promise<CategoryLookupRecord | null>;
  findListingForUpdate(listingId: string): Promise<PersistedListingRecord | null>;
  countDraftsBySeller(sellerId: string): Promise<number>;
  countActiveBySeller(sellerId: string): Promise<number>;
  countPublishesInLast24h(sellerId: string, since: Date): Promise<number>;
  countReadyImages(listingId: string): Promise<number>;
  isPointInActiveServiceBoundary(lat: number, lng: number, district?: string): Promise<boolean>;
  createListing(record: PersistedListingRecord): Promise<PersistedListingRecord>;
  updateListingWithCas(
    listingId: string,
    expectedVersion: number,
    next: PersistedListingRecord,
  ): Promise<PersistedListingRecord | null>;
  /** Persists or clears the plot outline. Returns `false` when the polygon is not usable. */
  setListingBoundary(
    listingId: string,
    boundary: ListingBoundaryGeoJson | null,
  ): Promise<boolean>;
  recordPriceHistory(input: {
    readonly listingId: string;
    readonly oldPriceInr: number;
    readonly newPriceInr: number;
    readonly changedById?: string;
    readonly changedAt: Date;
  }): Promise<void>;
  findMediaById(listingId: string, mediaId: string): Promise<ListingMediaRecord | null>;
  deleteMediaById(listingId: string, mediaId: string): Promise<boolean>;
}

export interface ListingRepository {
  runInTransaction<T>(fn: (tx: ListingTx) => Promise<T>): Promise<T>;
}

export interface ListingServiceDeps {
  readonly repo: ListingRepository;
  readonly generateId?: () => string;
  readonly generatePublicCode?: () => string;
  /** Optional override for Thiruvananthapuram `ST_Contains` service boundary check. */
  readonly checkServiceBoundary?: (lat: number, lng: number, district?: string) => Promise<boolean>;
}

function defaultId(): string {
  return globalThis.crypto.randomUUID();
}

function defaultPublicCode(): string {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  let out = 'SX-';
  for (let i = 0; i < 6; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)] ?? '0';
  }
  return out;
}

function withNormalizedArea(
  modeKey: string,
  categoryKey: string,
  attributes: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  if (modeKey !== 'real_estate' && !categoryKey.startsWith('real_estate.')) {
    return { ...attributes };
  }
  const normalized = computeNormalizedAreaSqft(attributes);
  if (normalized === null) {
    return { ...attributes };
  }
  return { ...attributes, area_sqft_normalized: normalized };
}

function isLiveListingStatus(status: ListingStatus): boolean {
  return status === 'ACTIVE' || status === 'PAUSED' || status === 'RESERVED';
}

function assertVersionMatches(current: PersistedListingRecord, expectedVersion?: number): void {
  if (expectedVersion !== undefined && current.version !== expectedVersion) {
    throw DomainError.conflict(
      `Listing version conflict: expected ${expectedVersion}, found ${current.version}`,
    );
  }
}

async function storeBoundary(
  tx: ListingTx,
  listingId: string,
  boundary: ListingBoundaryGeoJson | null,
): Promise<void> {
  if (!(await tx.setListingBoundary(listingId, boundary))) {
    throw DomainError.validation('Plot boundary is not a valid polygon', [
      {
        field: 'boundary',
        issue: 'invalid_polygon',
        message: 'Boundary lines must not cross and must enclose an area',
      },
    ]);
  }
}

async function applyCommandWithCas(
  tx: ListingTx,
  current: PersistedListingRecord,
  command: ListingCommand,
  ctx: MachineContext,
  extraPatch?: Partial<
    Pick<
      PersistedListingRecord,
      'openToExchange' | 'updatedAt' | 'localityId' | 'localityName' | 'district'
    >
  >,
): Promise<ListingServiceResult> {
  const transition = transitionListing(current, command, ctx);
  const nextAttrs = withNormalizedArea(
    transition.state.modeKey,
    transition.state.categoryKey,
    transition.state.attributes,
  );

  const nextRecord: PersistedListingRecord = {
    ...current,
    ...transition.state,
    attributes: Object.freeze(nextAttrs),
    ...(extraPatch?.openToExchange !== undefined
      ? { openToExchange: extraPatch.openToExchange }
      : {}),
    ...(extraPatch?.localityName !== undefined && extraPatch.district !== undefined
      ? {
          localityId: extraPatch.localityId ?? null,
          localityName: extraPatch.localityName,
          district: extraPatch.district,
        }
      : {}),
    updatedAt: extraPatch?.updatedAt ?? ctx.now,
  };

  const saved = await tx.updateListingWithCas(current.id, current.version, nextRecord);
  if (saved === null) {
    throw DomainError.conflict(
      `Optimistic lock conflict updating listing ${current.id} at version ${current.version}`,
    );
  }

  for (const effect of transition.effects) {
    if (effect.kind === 'RECORD_PRICE_HISTORY') {
      await tx.recordPriceHistory({
        listingId: effect.listingId,
        oldPriceInr: effect.oldPriceInr,
        newPriceInr: effect.newPriceInr,
        ...(ctx.actorId ?? ctx.actor?.userId
          ? { changedById: ctx.actorId ?? ctx.actor?.userId }
          : {}),
        changedAt: ctx.now,
      });
    }
  }

  return {
    listing: saved,
    events: transition.events,
    effects: transition.effects,
  };
}

/**
 * Transactional Listing Lifecycle Service (`P1-DOM-02`).
 *
 * Wraps the pure `listingMachine` inside a DB transaction with row lock (`FOR UPDATE`)
 * and optimistic `version` CAS, enforcing category schema validation, `area_sqft_normalized`,
 * Thiruvananthapuram `ST_Contains` publish boundary, tier/new-account quotas, and
 * last-READY-photo protection on live listings.
 */
export class ListingService {
  private readonly repo: ListingRepository;
  private readonly generateId: () => string;
  private readonly generatePublicCode: () => string;
  private readonly checkServiceBoundary?: (
    lat: number,
    lng: number,
    district?: string,
  ) => Promise<boolean>;

  constructor(deps: ListingServiceDeps) {
    this.repo = deps.repo;
    this.generateId = deps.generateId ?? defaultId;
    this.generatePublicCode = deps.generatePublicCode ?? defaultPublicCode;
    this.checkServiceBoundary = deps.checkServiceBoundary;
  }

  public createDraft(
    input: CreateListingServiceInput,
    ctx: MachineContext,
  ): Promise<ListingServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const category = await tx.findCategoryByKey(input.categoryKey);
      if (!category) {
        throw DomainError.validation(`Unknown category "${input.categoryKey}"`, [
          { field: 'categoryKey', issue: 'unknown_category', message: 'Category does not exist' },
        ]);
      }

      const currentDraftCount = await tx.countDraftsBySeller(input.sellerId);
      const id = input.id ?? this.generateId();
      const publicCode = input.publicCode ?? this.generatePublicCode();

      const transition = createListingDraft(
        {
          id,
          sellerId: input.sellerId,
          modeKey: input.modeKey,
          categoryKey: input.categoryKey,
          listingType: input.listingType,
          title: input.title,
          description: input.description,
          priceInr: input.priceInr,
          ...(input.negotiable !== undefined ? { negotiable: input.negotiable } : {}),
          condition: input.condition,
          ...(input.attributes !== undefined ? { attributes: input.attributes } : {}),
          exactLat: input.exactLat,
          exactLng: input.exactLng,
          ...(input.locationPrecision !== undefined
            ? { locationPrecision: input.locationPrecision }
            : {}),
          ...(input.fuzzSecret !== undefined ? { fuzzSecret: input.fuzzSecret } : {}),
          readyImageCount: 0,
          currentDraftCount,
          categorySchema: category.schema,
        },
        ctx,
      );

      const normalizedAttrs = withNormalizedArea(
        transition.state.modeKey,
        transition.state.categoryKey,
        transition.state.attributes,
      );

      const record: PersistedListingRecord = {
        ...transition.state,
        attributes: Object.freeze(normalizedAttrs),
        publicCode,
        categoryId: category.id,
        localityId: input.localityId ?? null,
        localityName: input.localityName.trim(),
        district: input.district.trim(),
        language: input.language ?? 'en',
        openToExchange: input.openToExchange ?? false,
        relistCount: 0,
        previousListingId: input.previousListingId ?? null,
        createdAt: ctx.now,
        updatedAt: ctx.now,
      };

      const saved = await tx.createListing(record);
      if (input.boundary && isRealEstateListing(saved.modeKey, saved.categoryKey)) {
        await storeBoundary(tx, saved.id, input.boundary);
      }
      return {
        listing: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public editListing(
    input: EditListingServiceInput,
    ctx: MachineContext,
  ): Promise<ListingServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findListingForUpdate(input.listingId);
      if (!current) {
        throw DomainError.notFound(`Listing "${input.listingId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const nextCategoryKey = input.categoryKey ?? current.categoryKey;
      const category = await tx.findCategoryByKey(nextCategoryKey);
      if (!category) {
        throw DomainError.validation(`Unknown category "${nextCategoryKey}"`, [
          { field: 'categoryKey', issue: 'unknown_category', message: 'Category does not exist' },
        ]);
      }

      const categoryChanged = category.key !== current.categoryKey;
      const isRealEstate = isRealEstateListing(category.modeKey, category.key);
      // Before publish the category may change; its mode and FK have to follow it.
      const editable: PersistedListingRecord =
        categoryChanged && current.publishedAt === null
          ? {
              ...current,
              modeKey: category.modeKey,
              categoryId: category.id,
              ...(isRealEstate ? { condition: null } : {}),
            }
          : current;

      const readyImageCount = await tx.countReadyImages(current.id);
      const command: ListingCommand = {
        type: 'EDIT',
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.listingType !== undefined ? { listingType: input.listingType } : {}),
        ...(input.categoryKey !== undefined ? { categoryKey: input.categoryKey } : {}),
        ...(input.priceInr !== undefined ? { priceInr: input.priceInr } : {}),
        ...(input.negotiable !== undefined ? { negotiable: input.negotiable } : {}),
        ...(input.condition !== undefined ? { condition: input.condition } : {}),
        ...(input.attributes !== undefined ? { attributes: input.attributes } : {}),
        categorySchema: category.schema,
        ...(input.exactLat !== undefined ? { exactLat: input.exactLat } : {}),
        ...(input.exactLng !== undefined ? { exactLng: input.exactLng } : {}),
        ...(input.locationPrecision !== undefined
          ? { locationPrecision: input.locationPrecision }
          : {}),
        ...(input.fuzzSecret !== undefined ? { fuzzSecret: input.fuzzSecret } : {}),
        readyImageCount,
        ...(input.prohibitedPrecheckHit !== undefined
          ? { prohibitedPrecheckHit: input.prohibitedPrecheckHit }
          : {}),
      };

      const result = await applyCommandWithCas(tx, editable, command, ctx, {
        ...(input.openToExchange !== undefined ? { openToExchange: input.openToExchange } : {}),
        ...(input.locality !== undefined ? input.locality : {}),
      });
      if (!isRealEstate) {
        if (categoryChanged) {
          await storeBoundary(tx, current.id, null);
        }
      } else if (input.boundary !== undefined) {
        await storeBoundary(tx, current.id, input.boundary);
      }
      return result;
    });
  }

  public publishListing(
    input: PublishListingServiceInput,
    ctx: MachineContext,
  ): Promise<ListingServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findListingForUpdate(input.listingId);
      if (!current) {
        throw DomainError.notFound(`Listing "${input.listingId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const category = await tx.findCategoryByKey(current.categoryKey);
      if (!category) {
        throw DomainError.validation(`Unknown category "${current.categoryKey}"`);
      }

      // Validate attributes explicitly before quota/boundary checks so field errors surface cleanly
      assertHasTitleForPublish(current.title);
      assertListingAttributesMatchSchema(
        current.attributes,
        category.schema,
        current.listingType,
        { priceInr: current.priceInr, condition: current.condition },
      );

      const readyImageCount = await tx.countReadyImages(current.id);
      assertHasReadyPhotoForPublish(readyImageCount);

      const inServiceBoundary = this.checkServiceBoundary
        ? await this.checkServiceBoundary(current.exactLat, current.exactLng, current.district)
        : await tx.isPointInActiveServiceBoundary(
            current.exactLat,
            current.exactLng,
            current.district,
          );

      const activeListingsCount = await tx.countActiveBySeller(current.sellerId);
      const since24h = new Date(ctx.now.getTime() - MS_PER_DAY);
      const publishesInLast24h = await tx.countPublishesInLast24h(current.sellerId, since24h);
      if (input.activeListingsLimit !== undefined) {
        const since30d = new Date(ctx.now.getTime() - 30 * MS_PER_DAY);
        const publishesInLast30d = await tx.countPublishesInLast24h(current.sellerId, since30d);
        if (publishesInLast30d >= input.activeListingsLimit) {
          throw DomainError.quotaExceeded(
            `Monthly listing limit (${input.activeListingsLimit}/month) reached. On a free account, each friend who joins and verifies their phone adds 5 ads a month, up to 255.`,
          );
        }
      }

      const hydrated: PersistedListingRecord = {
        ...current,
        readyImageCount,
      };

      return applyCommandWithCas(
        tx,
        hydrated,
        {
          type: 'PUBLISH',
          quota: {
            activeListingsCount,
            ...(input.quotaTier !== undefined ? { quotaTier: input.quotaTier } : {}),
            ...(input.activeListingsLimit !== undefined
              ? { activeListingsLimit: input.activeListingsLimit }
              : {}),
            publishesInLast24h,
            inServiceBoundary,
            categorySchema: category.schema,
            ...(input.requiresMandatoryReview !== undefined
              ? { requiresMandatoryReview: input.requiresMandatoryReview }
              : {}),
            ...(input.prePublishRiskScore !== undefined
              ? { prePublishRiskScore: input.prePublishRiskScore }
              : {}),
          },
        },
        ctx,
      );
    });
  }

  public duplicateAsDraft(
    input: DuplicateDraftServiceInput,
    ctx: MachineContext,
  ): Promise<ListingServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const source = await tx.findListingForUpdate(input.sourceListingId);
      if (!source) {
        throw DomainError.notFound(`Source listing "${input.sourceListingId}" not found`);
      }
      const actorId = ctx.actor?.userId ?? ctx.actorId;
      if (actorId !== source.sellerId) {
        throw DomainError.forbidden('Only the listing owner can duplicate a listing');
      }

      const category = await tx.findCategoryByKey(source.categoryKey);
      if (!category) {
        throw DomainError.validation(`Unknown category "${source.categoryKey}"`);
      }

      const currentDraftCount = await tx.countDraftsBySeller(source.sellerId);
      const id = input.newId ?? this.generateId();
      const publicCode = input.newPublicCode ?? this.generatePublicCode();

      const transition = createListingDraft(
        {
          id,
          sellerId: source.sellerId,
          modeKey: source.modeKey,
          categoryKey: source.categoryKey,
          listingType: source.listingType,
          title: input.titleOverride ?? source.title,
          description: source.description,
          priceInr: input.priceOverrideInr ?? source.priceInr,
          negotiable: source.negotiable,
          condition: source.condition,
          attributes: source.attributes,
          exactLat: source.exactLat,
          exactLng: source.exactLng,
          locationPrecision: source.locationPrecision,
          ...(input.fuzzSecret !== undefined ? { fuzzSecret: input.fuzzSecret } : {}),
          readyImageCount: 0,
          currentDraftCount,
          categorySchema: category.schema,
        },
        ctx,
      );

      const normalizedAttrs = withNormalizedArea(
        transition.state.modeKey,
        transition.state.categoryKey,
        transition.state.attributes,
      );

      const record: PersistedListingRecord = {
        ...transition.state,
        attributes: Object.freeze(normalizedAttrs),
        publicCode,
        categoryId: source.categoryId,
        localityId: source.localityId,
        localityName: source.localityName,
        district: source.district,
        language: source.language,
        openToExchange: source.openToExchange,
        relistCount: source.relistCount + 1,
        previousListingId: source.id,
        createdAt: ctx.now,
        updatedAt: ctx.now,
      };

      const saved = await tx.createListing(record);
      return {
        listing: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public pauseListing(
    listingId: string,
    ctx: MachineContext,
    options?: { readonly expectedVersion?: number; readonly hasAcceptedOffer?: boolean },
  ): Promise<ListingServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findListingForUpdate(listingId);
      if (!current) {
        throw DomainError.notFound(`Listing "${listingId}" not found`);
      }
      assertVersionMatches(current, options?.expectedVersion);

      return applyCommandWithCas(
        tx,
        current,
        {
          type: 'PAUSE',
          ...(options?.hasAcceptedOffer !== undefined
            ? { hasAcceptedOffer: options.hasAcceptedOffer }
            : {}),
        },
        ctx,
      );
    });
  }

  public resumeListing(
    listingId: string,
    ctx: MachineContext,
    options?: { readonly expectedVersion?: number; readonly quotaTier?: QuotaTier },
  ): Promise<ListingServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findListingForUpdate(listingId);
      if (!current) {
        throw DomainError.notFound(`Listing "${listingId}" not found`);
      }
      assertVersionMatches(current, options?.expectedVersion);

      const activeListingsCount = await tx.countActiveBySeller(current.sellerId);
      return applyCommandWithCas(
        tx,
        current,
        {
          type: 'RESUME',
          activeListingsCount,
          ...(options?.quotaTier !== undefined ? { quotaTier: options.quotaTier } : {}),
        },
        ctx,
      );
    });
  }

  public reserveListing(
    listingId: string,
    ctx: MachineContext,
    options?: {
      readonly expectedVersion?: number;
      readonly hours?: number;
      readonly acceptedOfferId?: string;
    },
  ): Promise<ListingServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findListingForUpdate(listingId);
      if (!current) {
        throw DomainError.notFound(`Listing "${listingId}" not found`);
      }
      assertVersionMatches(current, options?.expectedVersion);

      return applyCommandWithCas(
        tx,
        current,
        {
          type: 'RESERVE',
          ...(options?.hours !== undefined ? { hours: options.hours } : {}),
          ...(options?.acceptedOfferId !== undefined
            ? { acceptedOfferId: options.acceptedOfferId }
            : {}),
        },
        ctx,
      );
    });
  }

  public releaseReservation(
    listingId: string,
    ctx: MachineContext,
    options?: { readonly expectedVersion?: number },
  ): Promise<ListingServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findListingForUpdate(listingId);
      if (!current) {
        throw DomainError.notFound(`Listing "${listingId}" not found`);
      }
      assertVersionMatches(current, options?.expectedVersion);

      return applyCommandWithCas(tx, current, { type: 'RELEASE_RESERVATION' }, ctx);
    });
  }

  public markSold(
    listingId: string,
    ctx: MachineContext,
    options?: { readonly expectedVersion?: number; readonly buyerConversationId?: string },
  ): Promise<ListingServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findListingForUpdate(listingId);
      if (!current) {
        throw DomainError.notFound(`Listing "${listingId}" not found`);
      }
      assertVersionMatches(current, options?.expectedVersion);

      return applyCommandWithCas(
        tx,
        current,
        {
          type: 'MARK_SOLD',
          ...(options?.buyerConversationId !== undefined
            ? { buyerConversationId: options.buyerConversationId }
            : {}),
        },
        ctx,
      );
    });
  }

  public renewListing(
    listingId: string,
    ctx: MachineContext,
    options?: { readonly expectedVersion?: number; readonly quotaTier?: QuotaTier },
  ): Promise<ListingServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findListingForUpdate(listingId);
      if (!current) {
        throw DomainError.notFound(`Listing "${listingId}" not found`);
      }
      assertVersionMatches(current, options?.expectedVersion);

      const activeListingsCount = await tx.countActiveBySeller(current.sellerId);
      return applyCommandWithCas(
        tx,
        current,
        {
          type: 'RENEW',
          activeListingsCount,
          ...(options?.quotaTier !== undefined ? { quotaTier: options.quotaTier } : {}),
        },
        ctx,
      );
    });
  }

  public removeListing(
    listingId: string,
    ctx: MachineContext,
    options?: { readonly expectedVersion?: number },
  ): Promise<ListingServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findListingForUpdate(listingId);
      if (!current) {
        throw DomainError.notFound(`Listing "${listingId}" not found`);
      }
      assertVersionMatches(current, options?.expectedVersion);

      return applyCommandWithCas(tx, current, { type: 'REMOVE' }, ctx);
    });
  }

  /**
   * Deletes a media item from a listing while atomically enforcing that live listings
   * (`ACTIVE`, `PAUSED`, `RESERVED`) never lose their last `READY` photo (`10 §3.3`, `P1-DOM-02`).
   */
  public deleteListingMedia(
    input: DeleteMediaServiceInput,
    ctx: MachineContext,
  ): Promise<{ readonly deleted: true; readonly remainingReadyImages: number }> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findListingForUpdate(input.listingId);
      if (!current) {
        throw DomainError.notFound(`Listing "${input.listingId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const actorId = ctx.actor?.userId ?? ctx.actorId;
      if (actorId !== current.sellerId) {
        throw DomainError.forbidden('Only the listing owner can delete listing media');
      }

      const media = await tx.findMediaById(input.listingId, input.mediaId);
      if (!media) {
        throw DomainError.notFound(`Media "${input.mediaId}" not found on listing "${input.listingId}"`);
      }

      const readyCount = await tx.countReadyImages(input.listingId);
      if (
        isLiveListingStatus(current.status) &&
        media.type === 'IMAGE' &&
        media.status === 'READY' &&
        readyCount <= 1
      ) {
        throw DomainError.invalidTransition(
          'Cannot delete the last READY photo on a live listing',
        );
      }

      const deleted = await tx.deleteMediaById(input.listingId, input.mediaId);
      if (!deleted) {
        throw DomainError.notFound(`Media "${input.mediaId}" not found`);
      }

      const remainingReadyImages =
        media.type === 'IMAGE' && media.status === 'READY'
          ? Math.max(0, readyCount - 1)
          : readyCount;

      return { deleted: true as const, remainingReadyImages };
    });
  }
}

interface RawLockedListingRow {
  id: string;
  public_code: string;
  seller_id: string;
  mode_key: string;
  category_id: string;
  category_key: string;
  locality_id: string | null;
  locality_name: string;
  district: string;
  listing_type: ListingType;
  status: ListingStatus;
  title: string;
  description: string;
  language: Language;
  price_inr: number;
  negotiable: boolean;
  open_to_exchange: boolean;
  condition: ItemCondition | null;
  attributes: Record<string, unknown>;
  exact_lat: number;
  exact_lng: number;
  public_lat: number;
  public_lng: number;
  location_precision: LocationPrecision;
  fuzz_epoch: number;
  risk_score: number;
  risk_level: RiskLevel;
  published_at: Date | null;
  expires_at: Date | null;
  sold_at: Date | null;
  deleted_at: Date | null;
  reserved_until: Date | null;
  reserved_offer_id: string | null;
  boosted_until: Date | null;
  boost_plan: BoostPlan | null;
  relist_count: number;
  previous_listing_id: string | null;
  version: number;
  created_at: Date;
  updated_at: Date;
}

/**
 * Production Prisma repository implementation using `SELECT ... FOR UPDATE`,
 * `ST_Contains` service-boundary checking, and optimistic `version` CAS (`updateMany`).
 */
export function createPrismaListingRepository(prisma: PrismaClient): ListingRepository {
  return {
    async runInTransaction<T>(fn: (tx: ListingTx) => Promise<T>): Promise<T> {
      return prisma.$transaction(async (trx) => {
        const txAdapter: ListingTx = {
          async findCategoryByKey(categoryKey) {
            const row = await trx.category.findUnique({ where: { key: categoryKey } });
            if (!row) return null;
            return {
              id: row.id,
              key: row.key,
              modeKey: row.modeKey,
              schema: row.schemaJson as unknown as CategorySchemaDto,
            };
          },

          async findListingForUpdate(listingId) {
            const rows = await trx.$queryRaw<RawLockedListingRow[]>(Prisma.sql`
              SELECT
                l.id,
                l.public_code,
                l.seller_id,
                l.mode_key,
                l.category_id,
                l.category_key,
                l.locality_id,
                l.locality_name,
                l.district,
                l.listing_type,
                l.status,
                l.title,
                l.description,
                l.language,
                l.price_inr,
                l.negotiable,
                l.open_to_exchange,
                l.condition,
                l.attributes,
                ST_Y(l.location::geometry) AS exact_lat,
                ST_X(l.location::geometry) AS exact_lng,
                l.public_lat,
                l.public_lng,
                l.location_precision,
                l.fuzz_epoch,
                l.risk_score,
                l.risk_level,
                l.published_at,
                l.expires_at,
                l.sold_at,
                l.deleted_at,
                l.reserved_until,
                l.reserved_offer_id,
                l.boosted_until,
                l.boost_plan,
                l.relist_count,
                l.previous_listing_id,
                l.version,
                l.created_at,
                l.updated_at
              FROM public.listings l
              WHERE l.id = ${listingId}::uuid
              FOR UPDATE
            `);
            const row = rows[0];
            if (!row) return null;
            const readyImageCount = await trx.listingMedia.count({
              where: { listingId: row.id, type: 'IMAGE', status: 'READY' },
            });
            return {
              id: row.id,
              publicCode: row.public_code,
              sellerId: row.seller_id,
              modeKey: row.mode_key,
              categoryId: row.category_id,
              categoryKey: row.category_key,
              localityId: row.locality_id,
              localityName: row.locality_name,
              district: row.district,
              listingType: row.listing_type,
              status: row.status,
              title: row.title,
              description: row.description,
              language: row.language,
              priceInr: row.price_inr,
              negotiable: row.negotiable,
              openToExchange: row.open_to_exchange,
              condition: row.condition,
              attributes: Object.freeze({ ...(row.attributes ?? {}) }),
              exactLat: Number(row.exact_lat),
              exactLng: Number(row.exact_lng),
              publicLat: Number(row.public_lat),
              publicLng: Number(row.public_lng),
              locationPrecision: row.location_precision,
              fuzzEpoch: row.fuzz_epoch,
              readyImageCount,
              riskScore: row.risk_score,
              riskLevel: row.risk_level,
              publishedAt: row.published_at,
              expiresAt: row.expires_at,
              soldAt: row.sold_at,
              deletedAt: row.deleted_at,
              reservedUntil: row.reserved_until,
              reservedOfferId: row.reserved_offer_id,
              boostedUntil: row.boosted_until,
              boostPlan: row.boost_plan,
              relistCount: row.relist_count,
              previousListingId: row.previous_listing_id,
              version: row.version,
              createdAt: row.created_at,
              updatedAt: row.updated_at,
            };
          },

          countDraftsBySeller(sellerId) {
            return trx.listing.count({
              where: { sellerId, status: 'DRAFT', deletedAt: null },
            });
          },

          countActiveBySeller(sellerId) {
            return trx.listing.count({
              where: {
                sellerId,
                status: { in: ['ACTIVE', 'RESERVED'] },
                deletedAt: null,
              },
            });
          },

          countPublishesInLast24h(sellerId, since) {
            return trx.listing.count({
              where: {
                sellerId,
                publishedAt: { gte: since },
              },
            });
          },

          countReadyImages(listingId) {
            return trx.listingMedia.count({
              where: { listingId, type: 'IMAGE', status: 'READY' },
            });
          },

          async isPointInActiveServiceBoundary(lat, lng, _district) {
            // Sell-Ox is open pan-India: accept any valid WGS84 coordinate within
            // India's geographic bounding box (Indira Point 6.0°N to Ladakh 37.6°N,
            // Kutch 68.0°E to Arunachal 97.6°E, including Lakshadweep & Andaman/Nicobar).
            return (
              Number.isFinite(lat) &&
              Number.isFinite(lng) &&
              lat >= 6.0 &&
              lat <= 37.6 &&
              lng >= 68.0 &&
              lng <= 97.6
            );
          },

          async createListing(record) {
            await trx.$executeRaw(Prisma.sql`
              INSERT INTO public.listings (
                id, public_code, seller_id, mode_key, category_id, category_key,
                locality_id, locality_name, district, listing_type, status,
                title, description, language, price_inr, negotiable, open_to_exchange,
                condition, attributes, location, public_location, location_precision,
                public_lat, public_lng, fuzz_epoch, relist_count, previous_listing_id,
                version, created_at, updated_at
              ) VALUES (
                ${record.id}::uuid,
                ${record.publicCode},
                ${record.sellerId}::uuid,
                ${record.modeKey},
                ${record.categoryId}::uuid,
                ${record.categoryKey},
                ${record.localityId}::uuid,
                ${record.localityName},
                ${record.district},
                ${record.listingType}::"ListingType",
                ${record.status}::"ListingStatus",
                ${record.title},
                ${record.description},
                ${record.language}::"Language",
                ${record.priceInr},
                ${record.negotiable},
                ${record.openToExchange},
                ${record.condition}::"ItemCondition",
                ${JSON.stringify(record.attributes)}::jsonb,
                ST_SetSRID(ST_MakePoint(${record.exactLng}::double precision, ${record.exactLat}::double precision), 4326)::geography,
                ST_SetSRID(ST_MakePoint(${record.publicLng}::double precision, ${record.publicLat}::double precision), 4326)::geography,
                ${record.locationPrecision}::"LocationPrecision",
                ${record.publicLat},
                ${record.publicLng},
                ${record.fuzzEpoch},
                ${record.relistCount},
                ${record.previousListingId}::uuid,
                ${record.version},
                ${record.createdAt},
                ${record.updatedAt}
              )
            `);
            return record;
          },

          async updateListingWithCas(listingId, expectedVersion, next) {
            const affected = await trx.$executeRaw(Prisma.sql`
              UPDATE public.listings
              SET
                mode_key = ${next.modeKey},
                category_id = ${next.categoryId}::uuid,
                locality_id = ${next.localityId}::uuid,
                locality_name = ${next.localityName},
                district = ${next.district},
                category_key = ${next.categoryKey},
                listing_type = ${next.listingType}::"ListingType",
                status = ${next.status}::"ListingStatus",
                title = ${next.title},
                description = ${next.description},
                price_inr = ${next.priceInr},
                negotiable = ${next.negotiable},
                open_to_exchange = ${next.openToExchange},
                condition = ${next.condition}::"ItemCondition",
                attributes = ${JSON.stringify(next.attributes)}::jsonb,
                location = ST_SetSRID(ST_MakePoint(${next.exactLng}::double precision, ${next.exactLat}::double precision), 4326)::geography,
                public_location = ST_SetSRID(ST_MakePoint(${next.publicLng}::double precision, ${next.publicLat}::double precision), 4326)::geography,
                location_precision = ${next.locationPrecision}::"LocationPrecision",
                public_lat = ${next.publicLat},
                public_lng = ${next.publicLng},
                fuzz_epoch = ${next.fuzzEpoch},
                risk_score = ${next.riskScore},
                risk_level = ${next.riskLevel}::"RiskLevel",
                published_at = ${next.publishedAt},
                expires_at = ${next.expiresAt},
                sold_at = ${next.soldAt},
                deleted_at = ${next.deletedAt},
                reserved_until = ${next.reservedUntil},
                reserved_offer_id = ${next.reservedOfferId}::uuid,
                boosted_until = ${next.boostedUntil},
                boost_plan = ${next.boostPlan}::"BoostPlan",
                version = ${next.version},
                updated_at = ${next.updatedAt}
              WHERE id = ${listingId}::uuid
                AND version = ${expectedVersion}
            `);
            return Number(affected) === 1 ? next : null;
          },

          async setListingBoundary(listingId, boundary) {
            if (boundary === null) {
              await trx.$executeRaw(Prisma.sql`
                UPDATE public.listings SET boundary = NULL WHERE id = ${listingId}::uuid
              `);
              return true;
            }
            const affected = await trx.$executeRaw(Prisma.sql`
              WITH shape AS (
                SELECT ST_SetSRID(ST_GeomFromGeoJSON(${JSON.stringify(boundary)}::text), 4326) AS geom
              )
              UPDATE public.listings l
              SET boundary = shape.geom::geography
              FROM shape
              WHERE l.id = ${listingId}::uuid
                AND ST_IsValid(shape.geom)
                AND ST_Area(shape.geom::geography) > 0
            `);
            return Number(affected) === 1;
          },

          async recordPriceHistory(input) {
            await trx.listingPriceHistory.create({
              data: {
                listingId: input.listingId,
                oldPriceInr: input.oldPriceInr,
                newPriceInr: input.newPriceInr,
                ...(input.changedById !== undefined ? { changedById: input.changedById } : {}),
                source: 'SELLER',
                changedAt: input.changedAt,
              },
            });
          },

          async findMediaById(listingId, mediaId) {
            const row = await trx.listingMedia.findFirst({
              where: { id: mediaId, listingId },
              select: { id: true, listingId: true, status: true, type: true },
            });
            return row;
          },

          async deleteMediaById(listingId, mediaId) {
            const deleted = await trx.listingMedia.deleteMany({
              where: { id: mediaId, listingId },
            });
            return deleted.count > 0;
          },
        };

        return fn(txAdapter);
      });
    },
  };
}
