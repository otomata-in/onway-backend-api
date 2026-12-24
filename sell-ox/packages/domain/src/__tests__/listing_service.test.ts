import { describe, expect, it } from 'vitest';
import {
  buildListingCardSpecs,
  classifyCategoryPricingKind,
  resolveListingUnitPricing,
  toPricePerUnitDisplayDto,
  type CategorySchemaDto,
} from '@sellox/contracts';
import { isDomainError } from '../errors/DomainError.js';
import type { MachineContext } from '../machines/types.js';
import {
  computeNormalizedAreaSqft,
  ListingService,
  type CategoryLookupRecord,
  type ListingMediaRecord,
  type ListingRepository,
  type ListingTx,
  type PersistedListingRecord,
} from '../services/listingService.js';

const NOW = new Date('2026-04-01T10:00:00.000Z');
const OLD_ACCOUNT = new Date('2025-01-01T00:00:00.000Z');
const FUZZ_SECRET = '0123456789abcdef0123456789abcdef_secret';

const REAL_ESTATE_SCHEMA: CategorySchemaDto = {
  categoryKey: 'real_estate.land',
  modeKey: 'real_estate',
  schemaVersion: 1,
  name: { en: 'Land & Plots', ml: 'ഭൂമിയും പ്ലോട്ടുകളും' },
  allowedListingTypes: ['SALE'],
  requiresCondition: false,
  supportsBoundary: true,
  fields: [
    {
      key: 'area_cent',
      type: 'number',
      label: { en: 'Area (cent)', ml: 'വിസ്തീർണ്ണം (സെന്റ്)' },
      unit: 'cent',
      requiredForPublish: true,
      required: true,
      validation: { min: 0.5 },
    },
  ],
  facets: [],
  cardSlots: [],
  detailSections: [],
  sellSteps: [],
};

const GADGET_SCHEMA: CategorySchemaDto = {
  categoryKey: 'gadgets.phone',
  modeKey: 'gadgets',
  schemaVersion: 1,
  name: { en: 'Mobile Phones', ml: 'മൊബൈൽ ഫോണുകൾ' },
  allowedListingTypes: ['SALE', 'GIVEAWAY'],
  requiresCondition: true,
  supportsBoundary: false,
  fields: [
    {
      key: 'brand',
      type: 'string',
      label: { en: 'Brand', ml: 'ബ്രാൻഡ്' },
      requiredForPublish: true,
      required: true,
    },
    {
      key: 'storage_gb',
      type: 'integer',
      label: { en: 'Storage', ml: 'സ്റ്റോറേജ്' },
      requiredForPublish: true,
      required: true,
      validation: { min: 8 },
    },
  ],
  facets: [],
  cardSlots: [],
  detailSections: [],
  sellSteps: [],
};

function makeCtx(
  userId: string,
  overrides: Partial<NonNullable<MachineContext['actor']>> = {},
): MachineContext {
  return {
    now: NOW,
    actorId: userId,
    actor: {
      kind: 'USER',
      userId,
      role: 'USER',
      userStatus: 'ACTIVE',
      phoneVerified: true,
      isPro: false,
      accountCreatedAt: OLD_ACCOUNT,
      ...overrides,
    },
  };
}

class FakeListingRepo implements ListingRepository {
  public readonly categories = new Map<string, CategoryLookupRecord>();
  public readonly listings = new Map<string, PersistedListingRecord>();
  public readonly media = new Map<string, ListingMediaRecord[]>();
  public readonly priceHistory: Array<{
    listingId: string;
    oldPriceInr: number;
    newPriceInr: number;
  }> = [];
  public readonly boundaries = new Map<string, unknown>();
  public boundaryValid = true;
  public inBoundary = true;
  public activeCountOverride: number | null = null;
  public publishesLast24hOverride: number | null = null;
  public forceCasFail = false;

  constructor() {
    this.categories.set('real_estate.land', {
      id: 'cat-re-land',
      key: 'real_estate.land',
      modeKey: 'real_estate',
      schema: REAL_ESTATE_SCHEMA,
    });
    this.categories.set('gadgets.phone', {
      id: 'cat-phone',
      key: 'gadgets.phone',
      modeKey: 'gadgets',
      schema: GADGET_SCHEMA,
    });
  }

  public async runInTransaction<T>(fn: (tx: ListingTx) => Promise<T>): Promise<T> {
    const tx: ListingTx = {
      findCategoryByKey: async (key) => this.categories.get(key) ?? null,
      findListingForUpdate: async (id) => {
        const rec = this.listings.get(id);
        if (!rec) return null;
        const readyCount = (this.media.get(id) ?? []).filter(
          (m) => m.type === 'IMAGE' && m.status === 'READY',
        ).length;
        return { ...rec, readyImageCount: readyCount };
      },
      countDraftsBySeller: async (sellerId) =>
        [...this.listings.values()].filter(
          (l) => l.sellerId === sellerId && l.status === 'DRAFT' && l.deletedAt === null,
        ).length,
      countActiveBySeller: async (sellerId) =>
        this.activeCountOverride ??
        [...this.listings.values()].filter(
          (l) =>
            l.sellerId === sellerId &&
            (l.status === 'ACTIVE' || l.status === 'RESERVED') &&
            l.deletedAt === null,
        ).length,
      countPublishesInLast24h: async (sellerId, since) =>
        this.publishesLast24hOverride ??
        [...this.listings.values()].filter(
          (l) => l.sellerId === sellerId && l.publishedAt !== null && l.publishedAt >= since,
        ).length,
      countReadyImages: async (listingId) =>
        (this.media.get(listingId) ?? []).filter((m) => m.type === 'IMAGE' && m.status === 'READY')
          .length,
      isPointInActiveServiceBoundary: async () => this.inBoundary,
      createListing: async (record) => {
        this.listings.set(record.id, record);
        return record;
      },
      updateListingWithCas: async (id, expectedVersion, next) => {
        if (this.forceCasFail) return null;
        const cur = this.listings.get(id);
        if (!cur || cur.version !== expectedVersion) return null;
        this.listings.set(id, next);
        return next;
      },
      setListingBoundary: async (id, boundary) => {
        this.boundaries.set(id, boundary);
        return this.boundaryValid;
      },
      recordPriceHistory: async (input) => {
        this.priceHistory.push({
          listingId: input.listingId,
          oldPriceInr: input.oldPriceInr,
          newPriceInr: input.newPriceInr,
        });
      },
      findMediaById: async (listingId, mediaId) =>
        (this.media.get(listingId) ?? []).find((m) => m.id === mediaId) ?? null,
      deleteMediaById: async (listingId, mediaId) => {
        const list = this.media.get(listingId) ?? [];
        const idx = list.findIndex((m) => m.id === mediaId);
        if (idx === -1) return false;
        list.splice(idx, 1);
        this.media.set(listingId, list);
        return true;
      },
    };
    return fn(tx);
  }
}

describe('computeNormalizedAreaSqft', () => {
  it('converts cent, acre, sqm, and sqft to normalized square feet across legacy and schema keys', () => {
    expect(computeNormalizedAreaSqft({ area_sqft: 1250 })).toBe(1250);
    expect(computeNormalizedAreaSqft({ built_up_sqft: 1500 })).toBe(1500);
    expect(computeNormalizedAreaSqft({ carpet_sqft: 1120 })).toBe(1120);
    expect(computeNormalizedAreaSqft({ area_cent: 5 })).toBe(2178);
    expect(computeNormalizedAreaSqft({ plot_area_cents: 6 })).toBe(2613.6);
    expect(computeNormalizedAreaSqft({ area_acre: 1 })).toBe(43560);
    expect(computeNormalizedAreaSqft({ area_sqm: 100 })).toBeCloseTo(1076.39, 1);
    expect(computeNormalizedAreaSqft({ area: 10, area_unit: 'cent' })).toBe(4356);
    expect(computeNormalizedAreaSqft({ area_value: 6, area_unit: 'cents' })).toBe(2613.6);
    expect(computeNormalizedAreaSqft({ area_value: 1.5, area_unit: 'acres' })).toBe(65340);
    expect(computeNormalizedAreaSqft({ area_value: 850, area_unit: 'sqft' })).toBe(850);
    expect(computeNormalizedAreaSqft({ area_value: 100, area_unit: 'sqm' })).toBeCloseTo(1076.39, 1);
    expect(computeNormalizedAreaSqft({ brand: 'Apple' })).toBeNull();
  });

  it('resolves unit pricing and card specs accurately across unit-priced and discrete single-item categories', () => {
    expect(classifyCategoryPricingKind('real_estate.land', 'SALE')).toBe('PRIMARY_UNIT');
    expect(classifyCategoryPricingKind('real_estate.house', 'SALE')).toBe('AREA_RATE');
    expect(classifyCategoryPricingKind('commercial.wholesale_lot', 'SALE')).toBe('PRIMARY_UNIT');
    expect(classifyCategoryPricingKind('gadgets.mobile', 'SALE')).toBe('NONE');
    expect(classifyCategoryPricingKind('appliances.refrigerator', 'SALE')).toBe('NONE');
    expect(classifyCategoryPricingKind('motors.car', 'SALE')).toBe('NONE');

    const landUnit = resolveListingUnitPricing({
      categoryKey: 'real_estate.land',
      modeKey: 'real_estate',
      listingType: 'SALE',
      priceInr: 4_500_000,
      attributes: { area_value: 6, area_unit: 'cents' },
    });
    expect(landUnit?.pinFormatted).toBe('₹7.5L/cent');
    expect(
      toPricePerUnitDisplayDto({
        categoryKey: 'real_estate.land',
        modeKey: 'real_estate',
        listingType: 'SALE',
        priceInr: 4_500_000,
        attributes: { area_value: 6, area_unit: 'cents' },
      }),
    ).toEqual({ value: 750000, unit: 'cent', formatted: '₹7.5 L/cent' });
    expect(
      buildListingCardSpecs({
        categoryKey: 'real_estate.land',
        modeKey: 'real_estate',
        listingType: 'SALE',
        attributes: { area_value: 6, area_unit: 'cents' },
      }),
    ).toEqual(expect.arrayContaining([expect.objectContaining({ valueText: '6 Cents' })]));

    expect(
      toPricePerUnitDisplayDto({
        categoryKey: 'real_estate.house',
        modeKey: 'real_estate',
        listingType: 'SALE',
        priceInr: 6_750_000,
        attributes: { built_up_sqft: 1500 },
      }),
    ).toEqual({ value: 4500, unit: 'sqft', formatted: '₹4,500/sqft' });

    expect(
      toPricePerUnitDisplayDto({
        categoryKey: 'commercial.wholesale_lot',
        modeKey: 'commercial',
        listingType: 'SALE',
        priceInr: 10_000,
        attributes: { lot_quantity: 50, lot_unit: 'piece' },
      }),
    ).toEqual({ value: 200, unit: 'piece', formatted: '₹200/piece' });

    expect(
      toPricePerUnitDisplayDto({
        categoryKey: 'gadgets.mobile',
        modeKey: 'gadgets',
        listingType: 'SALE',
        priceInr: 48_000,
        attributes: { storage_gb: 128 },
      }),
    ).toBeNull();
    expect(
      toPricePerUnitDisplayDto({
        categoryKey: 'appliances.refrigerator',
        modeKey: 'appliances',
        listingType: 'SALE',
        priceInr: 14_000,
        attributes: { capacity_value: 260, capacity_unit: 'litres' },
      }),
    ).toBeNull();
    expect(
      toPricePerUnitDisplayDto({
        categoryKey: 'motors.car',
        modeKey: 'motors',
        listingType: 'SALE',
        priceInr: 550_000,
        attributes: { km_driven: 24000 },
      }),
    ).toBeNull();
  });
});

describe('ListingService (P1-DOM-02)', () => {
  it('creates real_estate draft, computes area_sqft_normalized, and enforces null condition', async () => {
    const repo = new FakeListingRepo();
    const service = new ListingService({ repo, generateId: () => 'lst-1', generatePublicCode: () => 'SX-111111' });

    const result = await service.createDraft(
      {
        sellerId: 'seller-1',
        modeKey: 'real_estate',
        categoryKey: 'real_estate.land',
        localityName: 'Kazhakkoottam',
        district: 'Thiruvananthapuram',
        listingType: 'SALE',
        title: '5 Cent Residential Plot near Technopark',
        description: 'Clear title, road access.',
        priceInr: 45_00_000,
        condition: null,
        attributes: { area_cent: 5 },
        exactLat: 8.5581,
        exactLng: 76.8816,
        fuzzSecret: FUZZ_SECRET,
      },
      makeCtx('seller-1'),
    );

    expect(result.listing.status).toBe('DRAFT');
    expect(result.listing.publicCode).toBe('SX-111111');
    expect(result.listing.attributes.area_sqft_normalized).toBe(2178);
    expect(result.events[0]?.type).toBe('ListingDraftCreated');
  });

  it('rejects draft creation with invalid category attributes', async () => {
    const repo = new FakeListingRepo();
    const service = new ListingService({ repo });

    await expect(
      service.createDraft(
        {
          sellerId: 'seller-1',
          modeKey: 'gadgets',
          categoryKey: 'gadgets.phone',
          localityName: 'Kazhakkoottam',
          district: 'Thiruvananthapuram',
          listingType: 'SALE',
          title: 'iPhone 15',
          description: 'Mint condition',
          priceInr: 55_000,
          condition: 'LIKE_NEW',
          attributes: { brand: 'Apple', storage_gb: 2 }, // below the 8 GB minimum
          exactLat: 8.5581,
          exactLng: 76.8816,
        },
        makeCtx('seller-1'),
      ),
    ).rejects.toSatisfy((err: unknown) => isDomainError(err) && err.code === 'VALIDATION_ERROR');
  });

  describe('incomplete drafts', () => {
    const minimal = {
      sellerId: 'seller-1',
      modeKey: 'gadgets',
      categoryKey: 'gadgets.phone',
      localityId: 'loc-old',
      localityName: 'Kazhakkoottam',
      district: 'Thiruvananthapuram',
      listingType: 'SALE' as const,
      title: 'Untitled Draft',
      description: '',
      priceInr: 0,
      condition: null,
      exactLat: 8.5581,
      exactLng: 76.8816,
    };

    it('saves a category-only draft, then blocks publish until every field is filled in', async () => {
      const repo = new FakeListingRepo();
      const service = new ListingService({ repo });
      const { listing } = await service.createDraft(minimal, makeCtx('seller-1'));
      expect(listing.status).toBe('DRAFT');
      repo.media.set(listing.id, [
        { id: 'm-1', listingId: listing.id, type: 'IMAGE', status: 'READY' },
      ]);

      const publish = () =>
        service.publishListing({ listingId: listing.id }, makeCtx('seller-1'));
      const fill = (patch: Record<string, unknown>) =>
        service.editListing({ listingId: listing.id, ...patch }, makeCtx('seller-1'));
      const missing = async () => {
        const err: unknown = await publish().catch((e: unknown) => e);
        return isDomainError(err) ? (err.details ?? []).map((d) => d.field) : err;
      };

      expect(await missing()).toEqual(['title']);
      await fill({ title: 'iPhone 15' });
      expect(await missing()).toEqual([
        'condition',
        'priceInr',
        'attributes.brand',
        'attributes.storage_gb',
      ]);
      await fill({ attributes: { brand: 'Apple' }, condition: 'GOOD' });
      expect(await missing()).toEqual(['priceInr', 'attributes.storage_gb']);
      await fill({ attributes: { storage_gb: 128 }, priceInr: 50_000 });
      expect((await publish()).listing.status).toBe('ACTIVE');

      // Once live, required values can no longer be removed.
      await expect(fill({ priceInr: 0 })).rejects.toThrow();
    });

    it('moves mode, category FK and locality with the draft and drops stale attributes', async () => {
      const repo = new FakeListingRepo();
      const service = new ListingService({ repo });
      const { listing } = await service.createDraft(
        { ...minimal, condition: 'GOOD', attributes: { brand: 'Apple' } },
        makeCtx('seller-1'),
      );
      const boundary = {
        type: 'Polygon' as const,
        coordinates: [[[76.1, 8.1], [76.2, 8.1], [76.2, 8.2], [76.1, 8.1]]] as [number, number][][],
      };
      const edited = await service.editListing(
        {
          listingId: listing.id,
          categoryKey: 'real_estate.land',
          exactLat: 8.6,
          exactLng: 76.9,
          locality: { localityId: 'loc-new', localityName: 'Attingal', district: 'Thiruvananthapuram' },
          boundary,
        },
        makeCtx('seller-1'),
      );
      expect(edited.listing).toMatchObject({
        modeKey: 'real_estate',
        categoryId: 'cat-re-land',
        condition: null,
        attributes: {},
        localityId: 'loc-new',
        localityName: 'Attingal',
      });
      expect(repo.boundaries.get(listing.id)).toEqual(boundary);

      await service.editListing(
        { listingId: listing.id, categoryKey: 'gadgets.phone' },
        makeCtx('seller-1'),
      );
      expect(repo.boundaries.get(listing.id)).toBeNull();
    });

    it('rejects a boundary the database cannot store', async () => {
      const repo = new FakeListingRepo();
      repo.boundaryValid = false;
      await expect(
        new ListingService({ repo }).createDraft(
          {
            ...minimal,
            modeKey: 'real_estate',
            categoryKey: 'real_estate.land',
            boundary: { type: 'Polygon', coordinates: [] },
          },
          makeCtx('seller-1'),
        ),
      ).rejects.toSatisfy((e: unknown) => isDomainError(e) && e.details?.[0]?.field === 'boundary');
    });
  });

  it('enforces TVM service boundary, READY photo, active cap (20/200), and new-account 3/24h cap on publish', async () => {
    const repo = new FakeListingRepo();
    const service = new ListingService({ repo, generateId: () => 'lst-pub' });

    const { listing } = await service.createDraft(
      {
        sellerId: 'seller-1',
        modeKey: 'gadgets',
        categoryKey: 'gadgets.phone',
        localityName: 'Technopark',
        district: 'Thiruvananthapuram',
        listingType: 'SALE',
        title: 'Pixel 8',
        description: 'Good phone',
        priceInr: 35_000,
        condition: 'GOOD',
        attributes: { brand: 'Google', storage_gb: 128 },
        exactLat: 8.5581,
        exactLng: 76.8816,
      },
      makeCtx('seller-1'),
    );

    // No READY photo yet
    await expect(
      service.publishListing({ listingId: listing.id }, makeCtx('seller-1')),
    ).rejects.toSatisfy((err: unknown) => isDomainError(err) && err.code === 'INVALID_STATE_TRANSITION');

    // Add 1 READY photo
    repo.media.set(listing.id, [
      { id: 'm-1', listingId: listing.id, type: 'IMAGE', status: 'READY' },
    ]);

    // Outside TVM service boundary
    repo.inBoundary = false;
    await expect(
      service.publishListing({ listingId: listing.id }, makeCtx('seller-1')),
    ).rejects.toSatisfy((err: unknown) => isDomainError(err) && err.code === 'FORBIDDEN');

    repo.inBoundary = true;

    // Free active cap reached (20)
    repo.activeCountOverride = 20;
    await expect(
      service.publishListing({ listingId: listing.id, quotaTier: 'FREE' }, makeCtx('seller-1')),
    ).rejects.toSatisfy((err: unknown) => isDomainError(err) && err.code === 'QUOTA_EXCEEDED');

    // Pro tier allows up to 200
    repo.publishesLast24hOverride = 0;
    repo.activeCountOverride = 25;
    const newAccountCtx = makeCtx('seller-1', {
      isPro: true,
      accountCreatedAt: new Date(NOW.getTime() - 2 * 3_600_000),
    });

    // New account 3/24h cap
    repo.publishesLast24hOverride = 3;
    await expect(
      service.publishListing({ listingId: listing.id, quotaTier: 'PRO' }, newAccountCtx),
    ).rejects.toSatisfy((err: unknown) => isDomainError(err) && err.code === 'QUOTA_EXCEEDED');

    // Succeeds when under cap
    repo.publishesLast24hOverride = 1;
    const published = await service.publishListing(
      { listingId: listing.id, quotaTier: 'PRO' },
      newAccountCtx,
    );
    expect(published.listing.status).toBe('ACTIVE');
    expect(published.listing.version).toBe(2);
    expect(published.events.some((e) => e.type === 'ListingPublished')).toBe(true);
  });

  it('prevents deleting the last READY photo on a live listing and allows deleting extra photo', async () => {
    const repo = new FakeListingRepo();
    const service = new ListingService({ repo, generateId: () => 'lst-media' });

    const { listing } = await service.createDraft(
      {
        sellerId: 'seller-1',
        modeKey: 'gadgets',
        categoryKey: 'gadgets.phone',
        localityName: 'Pattom',
        district: 'Thiruvananthapuram',
        listingType: 'SALE',
        title: 'OnePlus 12',
        description: 'Clean device',
        priceInr: 42_000,
        condition: 'LIKE_NEW',
        attributes: { brand: 'OnePlus', storage_gb: 256 },
        exactLat: 8.5241,
        exactLng: 76.9366,
      },
      makeCtx('seller-1'),
    );
    repo.media.set(listing.id, [
      { id: 'm-1', listingId: listing.id, type: 'IMAGE', status: 'READY' },
      { id: 'm-2', listingId: listing.id, type: 'IMAGE', status: 'READY' },
    ]);
    await service.publishListing({ listingId: listing.id }, makeCtx('seller-1'));

    const del1 = await service.deleteListingMedia(
      { listingId: listing.id, mediaId: 'm-1' },
      makeCtx('seller-1'),
    );
    expect(del1).toEqual({ deleted: true, remainingReadyImages: 1 });

    await expect(
      service.deleteListingMedia(
        { listingId: listing.id, mediaId: 'm-2' },
        makeCtx('seller-1'),
      ),
    ).rejects.toSatisfy((err: unknown) => isDomainError(err) && err.code === 'INVALID_STATE_TRANSITION');
  });

  it('supports optimistic version CAS conflict detection, edit price history, reserve, pause, resume, markSold, and duplicateAsDraft', async () => {
    const repo = new FakeListingRepo();
    let seq = 0;
    const service = new ListingService({
      repo,
      generateId: () => `lst-${++seq}`,
      generatePublicCode: () => `SX-00000${seq}`,
    });

    const draft = await service.createDraft(
      {
        sellerId: 'seller-1',
        modeKey: 'gadgets',
        categoryKey: 'gadgets.phone',
        localityName: 'Vellayambalam',
        district: 'Thiruvananthapuram',
        listingType: 'SALE',
        title: 'MacBook Air M2',
        description: '256GB Starlight',
        priceInr: 70_000,
        condition: 'LIKE_NEW',
        attributes: { brand: 'Apple', storage_gb: 256 },
        exactLat: 8.511,
        exactLng: 76.961,
      },
      makeCtx('seller-1'),
    );
    repo.media.set(draft.listing.id, [
      { id: 'm-1', listingId: draft.listing.id, type: 'IMAGE', status: 'READY' },
    ]);

    const published = await service.publishListing(
      { listingId: draft.listing.id, expectedVersion: 1 },
      makeCtx('seller-1'),
    );
    expect(published.listing.version).toBe(2);

    // Wrong expectedVersion throws CONFLICT
    await expect(
      service.pauseListing(draft.listing.id, makeCtx('seller-1'), { expectedVersion: 1 }),
    ).rejects.toSatisfy((err: unknown) => isDomainError(err) && err.code === 'CONFLICT');

    // Edit price records price history
    const edited = await service.editListing(
      { listingId: draft.listing.id, priceInr: 65_000, expectedVersion: 2 },
      makeCtx('seller-1'),
    );
    expect(edited.listing.priceInr).toBe(65_000);
    expect(repo.priceHistory).toEqual([
      { listingId: draft.listing.id, oldPriceInr: 70_000, newPriceInr: 65_000 },
    ]);

    // Pause -> Resume -> Reserve -> Mark sold
    const paused = await service.pauseListing(draft.listing.id, makeCtx('seller-1'));
    expect(paused.listing.status).toBe('PAUSED');

    const resumed = await service.resumeListing(draft.listing.id, makeCtx('seller-1'));
    expect(resumed.listing.status).toBe('ACTIVE');

    const reserved = await service.reserveListing(draft.listing.id, makeCtx('seller-1'), {
      hours: 24,
    });
    expect(reserved.listing.status).toBe('RESERVED');

    const sold = await service.markSold(draft.listing.id, makeCtx('seller-1'));
    expect(sold.listing.status).toBe('SOLD');

    // Forced DB CAS failure returns CONFLICT
    const dup = await service.duplicateAsDraft(
      { sourceListingId: draft.listing.id, titleOverride: 'MacBook Air M2 (Relist)' },
      makeCtx('seller-1'),
    );
    expect(dup.listing.status).toBe('DRAFT');
    expect(dup.listing.previousListingId).toBe(draft.listing.id);
    expect(dup.listing.relistCount).toBe(1);

    repo.forceCasFail = true;
    await expect(
      service.editListing({ listingId: dup.listing.id, title: 'Updated' }, makeCtx('seller-1')),
    ).rejects.toSatisfy((err: unknown) => isDomainError(err) && err.code === 'CONFLICT');
  });

  it('renews an expired listing via renewListing', async () => {
    const repo = new FakeListingRepo();
    const service = new ListingService({ repo, generateId: () => 'lst-exp' });

    const { listing } = await service.createDraft(
      {
        sellerId: 'seller-1',
        modeKey: 'gadgets',
        categoryKey: 'gadgets.phone',
        localityName: 'Ulloor',
        district: 'Thiruvananthapuram',
        listingType: 'SALE',
        title: 'iPad Air',
        description: 'M1 64GB',
        priceInr: 36_000,
        condition: 'GOOD',
        attributes: { brand: 'Apple', storage_gb: 64 },
        exactLat: 8.526,
        exactLng: 76.925,
      },
      makeCtx('seller-1'),
    );
    repo.listings.set(listing.id, {
      ...listing,
      status: 'EXPIRED',
      publishedAt: new Date('2026-02-01T00:00:00.000Z'),
      expiresAt: new Date('2026-03-03T00:00:00.000Z'),
      version: 3,
    });
    repo.media.set(listing.id, [
      { id: 'm-exp-1', listingId: listing.id, type: 'IMAGE', status: 'READY' },
    ]);

    const renewed = await service.renewListing(listing.id, makeCtx('seller-1'));
    expect(renewed.listing.status).toBe('ACTIVE');
    expect(renewed.listing.version).toBe(4);
    expect(renewed.listing.expiresAt).not.toBeNull();
  });
});
