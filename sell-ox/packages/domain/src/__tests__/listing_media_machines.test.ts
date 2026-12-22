import type { CategorySchemaDto, ListingStatus } from '@sellox/contracts';
import { describe, expect, it } from 'vitest';
import { isDomainError } from '../errors/DomainError.js';
import {
  assertActiveListingQuotaAvailable,
  assertHasReadyPhotoForPublish,
  assertListingAttributesMatchSchema,
  assertNewAccountPublishQuotaAvailable,
  assertValidListingCondition,
  assertValidListingPricingAndType,
  detectPriceDropAlert,
  getListingValidityDays,
  isListingEligibleForRenew,
  isRealEstateListing,
  MAX_DRAFT_LISTINGS_PER_USER,
  resolveActiveListingLimit,
} from '../guards/listingGuards.js';
import {
  assertValidCoordinates,
  computeFuzzedLocation,
  computeFuzzPolarVector,
  computePublicLocation,
  evaluateLocationMove,
  haversineDistanceMeters,
  projectPolarOffset,
  resolveVisibleLocation,
  shouldRotateFuzzEpoch,
} from '../guards/locationPrivacy.js';
import {
  createListingDraft,
  evaluateExpiringSoonReminder,
  isListingEditable,
  transitionListing,
  type ListingCommand,
  type ListingSnapshot,
} from '../machines/listingMachine.js';
import {
  assertCanDeleteMedia,
  assertValidMediaFormatAndSize,
  evaluateMediaOrphanGc,
  presignMediaUpload,
  transitionMedia,
  type MediaCommand,
  type MediaSnapshot,
} from '../machines/mediaMachine.js';
import type { MachineContext } from '../machines/types.js';

const NOW = new Date('2025-03-01T00:00:00.000Z');
const DAY = 86_400_000;
const HOUR = 3_600_000;
const SECRET = 'x'.repeat(40);

function codeOf(fn: () => unknown): string {
  try {
    fn();
  } catch (err) {
    if (isDomainError(err)) {
      return err.code;
    }
    throw err;
  }
  return 'NO_THROW';
}

function at(ms: number): Date {
  return new Date(NOW.getTime() + ms);
}

function userCtx(
  extra: {
    userId?: string;
    phoneVerified?: boolean;
    isPro?: boolean;
    accountCreatedAt?: Date;
    status?: 'ACTIVE' | 'SUSPENDED';
    requestId?: string;
  } = {},
): MachineContext {
  return {
    now: NOW,
    ...(extra.requestId !== undefined ? { requestId: extra.requestId } : {}),
    actor: {
      kind: 'USER',
      userId: extra.userId ?? 'seller-1',
      role: 'USER',
      userStatus: extra.status ?? 'ACTIVE',
      phoneVerified: extra.phoneVerified ?? true,
      ...(extra.isPro !== undefined ? { isPro: extra.isPro } : {}),
      ...(extra.accountCreatedAt !== undefined ? { accountCreatedAt: extra.accountCreatedAt } : {}),
    },
  };
}

function systemCtx(requestId?: string): MachineContext {
  return { now: NOW, actorKind: 'SYSTEM_WORKER', ...(requestId !== undefined ? { requestId } : {}) };
}

function modCtx(role: 'MODERATOR' | 'ADMIN' | 'USER' = 'MODERATOR', requestId?: string): MachineContext {
  return {
    now: NOW,
    actorId: 'mod-1',
    actorRole: role,
    ...(requestId !== undefined ? { requestId } : {}),
  };
}

function schemaFor(overrides: Partial<Record<string, unknown>> = {}): CategorySchemaDto {
  return {
    categoryKey: 'electronics.phones',
    modeKey: 'electronics',
    schemaVersion: 1,
    name: { en: 'Phones', ml: 'Phones' },
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    requiresCondition: true,
    supportsBoundary: false,
    fields: [
      {
        key: 'brand',
        type: 'string',
        label: { en: 'Brand', ml: 'Brand' },
        requiredForPublish: true,
      },
    ],
    facets: [],
    cardSlots: [],
    detailSections: [],
    sellSteps: [],
    ...overrides,
  } as unknown as CategorySchemaDto;
}

function listing(overrides: Partial<ListingSnapshot> = {}): ListingSnapshot {
  return {
    id: 'lst-1',
    sellerId: 'seller-1',
    modeKey: 'electronics',
    categoryKey: 'electronics.phones',
    listingType: 'SALE',
    status: 'ACTIVE',
    title: 'Phone',
    description: 'Good phone',
    priceInr: 1000,
    negotiable: true,
    condition: 'GOOD',
    attributes: { brand: 'Acme' },
    exactLat: 8.5581,
    exactLng: 76.8754,
    publicLat: 8.5601,
    publicLng: 76.8774,
    locationPrecision: 'APPROXIMATE',
    fuzzEpoch: 0,
    readyImageCount: 2,
    riskScore: 10,
    riskLevel: 'LOW',
    publishedAt: at(-20 * DAY),
    expiresAt: at(10 * DAY),
    soldAt: null,
    deletedAt: null,
    reservedUntil: null,
    reservedOfferId: null,
    boostedUntil: null,
    boostPlan: null,
    version: 3,
    ...overrides,
  };
}

function draft(overrides: Partial<ListingSnapshot> = {}): ListingSnapshot {
  return listing({
    status: 'DRAFT',
    publishedAt: null,
    expiresAt: null,
    riskScore: 0,
    ...overrides,
  });
}

const quota = { activeListingsCount: 0, inServiceBoundary: true };

function edit(l: ListingSnapshot, cmd: Omit<Extract<ListingCommand, { type: 'EDIT' }>, 'type'>, ctx = userCtx()) {
  return transitionListing(l, { type: 'EDIT', ...cmd }, ctx);
}

describe('listingGuards', () => {
  it('detects real estate and validity days', () => {
    expect(isRealEstateListing('real_estate')).toBe(true);
    expect(isRealEstateListing('x', 'real_estate.flats')).toBe(true);
    expect(isRealEstateListing('x', 'cars.suv')).toBe(false);
    expect(isRealEstateListing('x')).toBe(false);
    expect(getListingValidityDays('real_estate')).toBe(60);
    expect(getListingValidityDays('electronics', 'electronics.phones')).toBe(30);
  });

  it('validates pricing and type', () => {
    const base = { modeKey: 'electronics', categoryKey: 'electronics.phones' };
    expect(() =>
      assertValidListingPricingAndType({ ...base, listingType: 'SALE', priceInr: 5 }),
    ).not.toThrow();
    expect(() =>
      assertValidListingPricingAndType({ ...base, listingType: 'GIVEAWAY', priceInr: 0 }),
    ).not.toThrow();
    for (const priceInr of [1.5, -1, Number.MAX_SAFE_INTEGER, Number('x')]) {
      expect(codeOf(() => assertValidListingPricingAndType({ ...base, listingType: 'SALE', priceInr }))).toBe(
        'VALIDATION_ERROR',
      );
    }
    expect(
      codeOf(() =>
        assertValidListingPricingAndType({
          ...base,
          listingType: 'SALE',
          priceInr: '5' as unknown as number,
        }),
      ),
    ).toBe('VALIDATION_ERROR');
    expect(codeOf(() => assertValidListingPricingAndType({ ...base, listingType: 'GIVEAWAY', priceInr: 5 }))).toBe(
      'VALIDATION_ERROR',
    );
    expect(codeOf(() => assertValidListingPricingAndType({ ...base, listingType: 'SALE', priceInr: 0 }))).toBe(
      'VALIDATION_ERROR',
    );
    expect(codeOf(() => assertValidListingPricingAndType({ ...base, listingType: 'RENT', priceInr: 0 }))).toBe(
      'VALIDATION_ERROR',
    );
    // rent restricted to real estate
    expect(codeOf(() => assertValidListingPricingAndType({ ...base, listingType: 'RENT', priceInr: 10 }))).toBe(
      'VALIDATION_ERROR',
    );
    expect(() =>
      assertValidListingPricingAndType({ ...base, listingType: 'RENT', priceInr: 10, allowNonRealEstateRent: true }),
    ).not.toThrow();
    expect(() =>
      assertValidListingPricingAndType({ modeKey: 'real_estate', listingType: 'RENT', priceInr: 10 }),
    ).not.toThrow();
  });

  it('validates conditions', () => {
    expect(() => assertValidListingCondition({ modeKey: 'real_estate', condition: null })).not.toThrow();
    expect(codeOf(() => assertValidListingCondition({ modeKey: 'real_estate', condition: 'GOOD' }))).toBe(
      'VALIDATION_ERROR',
    );
    expect(() =>
      assertValidListingCondition({ modeKey: 'x', categoryKey: 'real_estate.flats', condition: null }),
    ).not.toThrow();
    expect(codeOf(() => assertValidListingCondition({ modeKey: 'x', condition: null }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => assertValidListingCondition({ modeKey: 'x', condition: undefined }))).toBe(
      'VALIDATION_ERROR',
    );
    expect(() =>
      assertValidListingCondition({ modeKey: 'x', condition: null, requiresCondition: false }),
    ).not.toThrow();
    expect(() =>
      assertValidListingCondition({ modeKey: 'x', condition: undefined, requiresCondition: false }),
    ).not.toThrow();
    expect(() => assertValidListingCondition({ modeKey: 'x', condition: 'NEW' })).not.toThrow();
    expect(
      codeOf(() =>
        assertValidListingCondition({ modeKey: 'x', condition: 'BROKEN' as unknown as 'NEW' }),
      ),
    ).toBe('VALIDATION_ERROR');
  });

  it('validates attributes against schema', () => {
    const out = assertListingAttributesMatchSchema({ brand: 'A' }, schemaFor(), 'SALE');
    expect(out).toEqual({ brand: 'A' });
    expect(codeOf(() => assertListingAttributesMatchSchema({}, schemaFor(), 'SALE'))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => assertListingAttributesMatchSchema({ brand: 'A' }, schemaFor(), 'RENT'))).toBe(
      'VALIDATION_ERROR',
    );
    try {
      assertListingAttributesMatchSchema({}, schemaFor(), 'SALE', { priceInr: 5, condition: 'GOOD' });
      expect.unreachable();
    } catch (err) {
      expect(isDomainError(err) && err.details?.[0]?.field).toBe('attributes.brand');
    }
  });

  it('resolves active listing limits and asserts quota', () => {
    expect(resolveActiveListingLimit({ customLimit: 5 })).toBe(5);
    expect(resolveActiveListingLimit({ quotaTier: 'PRO' })).toBe(200);
    expect(resolveActiveListingLimit({ isPro: true })).toBe(200);
    expect(resolveActiveListingLimit({ isDealerVerified: true })).toBe(200);
    expect(resolveActiveListingLimit({})).toBe(20);
    expect(assertActiveListingQuotaAvailable({ activeListingsCount: 19 })).toBe(20);
    expect(codeOf(() => assertActiveListingQuotaAvailable({ activeListingsCount: 20 }))).toBe('QUOTA_EXCEEDED');
  });

  it('enforces new-account publish velocity', () => {
    const young = at(-HOUR);
    const old = at(-3 * DAY);
    expect(codeOf(() => assertNewAccountPublishQuotaAvailable({ accountCreatedAt: young, now: NOW, publishesInLast24h: 3 }))).toBe(
      'QUOTA_EXCEEDED',
    );
    expect(() => assertNewAccountPublishQuotaAvailable({ accountCreatedAt: young, now: NOW, publishesInLast24h: 2 })).not.toThrow();
    expect(() => assertNewAccountPublishQuotaAvailable({ accountCreatedAt: old, now: NOW, publishesInLast24h: 9 })).not.toThrow();
    expect(codeOf(() => assertNewAccountPublishQuotaAvailable({ accountCreatedAt: young, now: new Date('x'), publishesInLast24h: 0 }))).toBe(
      'VALIDATION_ERROR',
    );
    expect(codeOf(() => assertNewAccountPublishQuotaAvailable({ accountCreatedAt: new Date('x'), now: NOW, publishesInLast24h: 0 }))).toBe(
      'VALIDATION_ERROR',
    );
  });

  it('requires a READY photo', () => {
    expect(() => assertHasReadyPhotoForPublish(1)).not.toThrow();
    expect(codeOf(() => assertHasReadyPhotoForPublish(0))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => assertHasReadyPhotoForPublish(1.5))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => assertHasReadyPhotoForPublish(Number.NaN))).toBe('INVALID_STATE_TRANSITION');
  });

  it('evaluates renew eligibility', () => {
    expect(isListingEligibleForRenew({ status: 'EXPIRED', expiresAt: null, now: NOW })).toBe(true);
    expect(isListingEligibleForRenew({ status: 'EXPIRED', expiresAt: null, deletedAt: null, now: NOW })).toBe(true);
    expect(isListingEligibleForRenew({ status: 'EXPIRED', expiresAt: null, deletedAt: NOW, now: NOW })).toBe(false);
    expect(isListingEligibleForRenew({ status: 'ACTIVE', expiresAt: at(6 * DAY), now: NOW })).toBe(true);
    expect(isListingEligibleForRenew({ status: 'ACTIVE', expiresAt: at(8 * DAY), now: NOW })).toBe(false);
    expect(isListingEligibleForRenew({ status: 'ACTIVE', expiresAt: null, now: NOW })).toBe(false);
    expect(isListingEligibleForRenew({ status: 'SOLD', expiresAt: at(DAY), now: NOW })).toBe(false);
    expect(codeOf(() => isListingEligibleForRenew({ status: 'EXPIRED', expiresAt: null, now: new Date('x') }))).toBe(
      'VALIDATION_ERROR',
    );
  });

  it('detects price drop alerts', () => {
    const big = detectPriceDropAlert({ oldPriceInr: 1000, newPriceInr: 900 });
    expect(big).toMatchObject({ shouldAlert: true, dropAmountInr: 100, dropPercent: 10, nextBaselineInr: 900 });
    expect(detectPriceDropAlert({ oldPriceInr: 1000, newPriceInr: 950 }).shouldAlert).toBe(true);
    const small = detectPriceDropAlert({ oldPriceInr: 1000, newPriceInr: 990 });
    expect(small).toMatchObject({ shouldAlert: false, dropAmountInr: 10, nextBaselineInr: 1000 });
    for (const [o, n] of [
      [1000, 1000],
      [1000, 1100],
      [0, 0],
      [1000, -1],
      [10.5, 5],
      [1000, 5.5],
    ] as const) {
      expect(detectPriceDropAlert({ oldPriceInr: o, newPriceInr: n })).toMatchObject({
        shouldAlert: false,
        dropAmountInr: 0,
      });
    }
    // baseline hysteresis
    expect(detectPriceDropAlert({ oldPriceInr: 1000, newPriceInr: 900, baselinePriceInr: 1000 }).shouldAlert).toBe(true);
    expect(detectPriceDropAlert({ oldPriceInr: 1000, newPriceInr: 900, baselinePriceInr: 920 }).shouldAlert).toBe(false);
    expect(detectPriceDropAlert({ oldPriceInr: 1000, newPriceInr: 900, baselinePriceInr: 800 }).shouldAlert).toBe(false);
    expect(detectPriceDropAlert({ oldPriceInr: 1000, newPriceInr: 900, baselinePriceInr: 0 })).toMatchObject({
      shouldAlert: false,
      dropRatio: 0,
    });
  });
});

describe('locationPrivacy', () => {
  it('validates coordinates', () => {
    expect(() => assertValidCoordinates(0, 0)).not.toThrow();
    expect(() => assertValidCoordinates(90, -180)).not.toThrow();
    expect(codeOf(() => assertValidCoordinates(91, 0))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => assertValidCoordinates(-91, 0))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => assertValidCoordinates(Number.NaN, 0))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => assertValidCoordinates(0, 181))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => assertValidCoordinates(0, -181, 'x'))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => assertValidCoordinates(0, Number.POSITIVE_INFINITY))).toBe('VALIDATION_ERROR');
  });

  it('computes haversine distances', () => {
    expect(haversineDistanceMeters(1, 2, 1, 2)).toBe(0);
    const d = haversineDistanceMeters(0, 0, 0, 1);
    expect(d).toBeGreaterThan(111_000);
    expect(d).toBeLessThan(111_400);
    expect(haversineDistanceMeters(0, 0, 0, 180)).toBeGreaterThan(20_000_000);
    expect(codeOf(() => haversineDistanceMeters(100, 0, 0, 0))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => haversineDistanceMeters(0, 0, 0, 200))).toBe('VALIDATION_ERROR');
  });

  it('decides fuzz epoch rotation', () => {
    expect(shouldRotateFuzzEpoch(0, 0, 0, 0.0005)).toBe(false);
    expect(shouldRotateFuzzEpoch(0, 0, 0, 0.002)).toBe(true);
    expect(shouldRotateFuzzEpoch(0, 0, 0, 0.002, 1_000)).toBe(false);
  });

  it('derives deterministic polar vectors', () => {
    const a = computeFuzzPolarVector(' id-1 ', SECRET);
    const b = computeFuzzPolarVector('id-1', SECRET, 0);
    expect(a).toEqual(b);
    expect(a.radiusM).toBeGreaterThanOrEqual(250);
    expect(a.radiusM).toBeLessThan(600);
    expect(computeFuzzPolarVector('id-1', SECRET, 1)).not.toEqual(a);
    expect(codeOf(() => computeFuzzPolarVector('  ', SECRET))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => computeFuzzPolarVector('id', 'short'))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => computeFuzzPolarVector('id', SECRET, -1))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => computeFuzzPolarVector('id', SECRET, 1.5))).toBe('VALIDATION_ERROR');
  });

  it('projects polar offsets', () => {
    expect(projectPolarOffset(10, 20, 0, 1)).toEqual({ lat: 10, lng: 20 });
    const p = projectPolarOffset(10, 20, 500, 0);
    expect(p.lat).toBeGreaterThan(10);
    expect(haversineDistanceMeters(10, 20, p.lat, p.lng)).toBeGreaterThan(490);
    expect(projectPolarOffset(10, 179.9999, 5_000, Math.PI / 2).lng).toBeLessThan(0);
    expect(projectPolarOffset(0, 180, 100, 0).lng).toBe(180);
    expect(codeOf(() => projectPolarOffset(10, 20, -1, 0))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => projectPolarOffset(10, 20, Number.NaN, 0))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => projectPolarOffset(95, 20, 1, 0))).toBe('VALIDATION_ERROR');
  });

  it('computes fuzzed and public locations', () => {
    const f = computeFuzzedLocation({ listingId: 'a', exactLat: 8.5, exactLng: 76.9, fuzzSecret: SECRET });
    const dist = haversineDistanceMeters(8.5, 76.9, f.publicLat, f.publicLng);
    expect(dist).toBeGreaterThan(240);
    expect(dist).toBeLessThan(610);
    const f2 = computeFuzzedLocation({ listingId: 'a', exactLat: 8.5, exactLng: 76.9, fuzzSecret: SECRET, fuzzEpoch: 2 });
    expect(f2.publicLat).not.toBe(f.publicLat);
    expect(codeOf(() => computeFuzzedLocation({ listingId: 'a', exactLat: 200, exactLng: 0, fuzzSecret: SECRET }))).toBe(
      'VALIDATION_ERROR',
    );

    const exact = computePublicLocation({
      listingId: 'a',
      exactLat: 8.5,
      exactLng: 76.9,
      fuzzSecret: SECRET,
      precision: 'EXACT',
    });
    expect(exact).toEqual({ publicLat: 8.5, publicLng: 76.9 });
    const approx = computePublicLocation({
      listingId: 'a',
      exactLat: 8.5,
      exactLng: 76.9,
      fuzzSecret: SECRET,
      precision: 'APPROXIMATE',
    });
    expect(approx).toEqual({ publicLat: f.publicLat, publicLng: f.publicLng });
    expect(codeOf(() => computePublicLocation({ listingId: 'a', exactLat: 99, exactLng: 999, fuzzSecret: SECRET, precision: 'EXACT' }))).toBe(
      'VALIDATION_ERROR',
    );
  });

  it('evaluates location moves', () => {
    const base = {
      oldLat: 8.5,
      oldLng: 76.9,
      currentPrecision: 'APPROXIMATE' as const,
      nextPrecision: 'APPROXIMATE' as const,
      currentFuzzEpoch: 4,
    };
    expect(evaluateLocationMove({ ...base, newLat: 8.5, newLng: 76.9 })).toMatchObject({
      distanceMovedM: 0,
      shouldRotateEpoch: false,
      nextFuzzEpoch: 4,
      requiresServiceBoundaryRecheck: false,
    });
    expect(evaluateLocationMove({ ...base, newLat: 8.502, newLng: 76.9 })).toMatchObject({
      shouldRotateEpoch: true,
      nextFuzzEpoch: 5,
      requiresServiceBoundaryRecheck: false,
    });
    expect(evaluateLocationMove({ ...base, newLat: 8.6, newLng: 76.9 })).toMatchObject({
      requiresServiceBoundaryRecheck: true,
    });
    expect(
      evaluateLocationMove({ ...base, currentPrecision: 'EXACT', newLat: 8.5, newLng: 76.9 }),
    ).toMatchObject({ shouldRotateEpoch: true, nextFuzzEpoch: 5 });
    expect(
      evaluateLocationMove({ ...base, currentPrecision: 'EXACT', nextPrecision: 'EXACT', newLat: 8.5, newLng: 76.9 }),
    ).toMatchObject({ shouldRotateEpoch: false });
  });

  it('resolves visible location', () => {
    const exact = { lat: 8.5, lng: 76.9 };
    const fuzzed = { lat: 8.51, lng: 76.91 };
    const boundary = { poly: 1 };
    expect(resolveVisibleLocation({ exact, fuzzed, precision: 'EXACT', boundary })).toMatchObject({
      lat: 8.5,
      precision: 'EXACT',
      configuredPrecision: 'EXACT',
      isExact: true,
      boundary,
    });
    expect(resolveVisibleLocation({ exact, fuzzed, precision: 'EXACT' }).boundary).toBeNull();
    expect(resolveVisibleLocation({ exact, fuzzed, precision: 'APPROXIMATE', viewerIsOwner: true })).toMatchObject({
      isExact: true,
      configuredPrecision: 'APPROXIMATE',
    });
    expect(resolveVisibleLocation({ exact, fuzzed, precision: 'APPROXIMATE', exactRevealedInDeal: true }).isExact).toBe(
      true,
    );
    expect(
      resolveVisibleLocation({ exact, fuzzed, precision: 'APPROXIMATE', exactRevealedInDeal: true, isMcpContext: true }),
    ).toMatchObject({ isExact: false, lat: 8.51, precision: 'APPROXIMATE' });
    expect(resolveVisibleLocation({ exact, fuzzed, precision: 'APPROXIMATE', boundary })).toMatchObject({
      isExact: false,
      lng: 76.91,
      boundary: null,
    });
    expect(
      codeOf(() => resolveVisibleLocation({ exact: { lat: 200, lng: 0 }, fuzzed, precision: 'EXACT' })),
    ).toBe('VALIDATION_ERROR');
    expect(
      codeOf(() => resolveVisibleLocation({ exact, fuzzed: { lat: 0, lng: 500 }, precision: 'EXACT' })),
    ).toBe('VALIDATION_ERROR');
  });
});

describe('listing helpers', () => {
  it('isListingEditable', () => {
    expect(isListingEditable('DRAFT')).toBe(true);
    expect(isListingEditable('SOLD')).toBe(false);
    expect(isListingEditable('REMOVED')).toBe(false);
  });

  it('evaluateExpiringSoonReminder', () => {
    const l = listing({ expiresAt: at(2 * DAY) });
    const res = evaluateExpiringSoonReminder(l, NOW);
    expect(res.shouldNotify).toBe(true);
    expect(res.dedupKey).toBe(`expiring:lst-1:${Math.floor(l.expiresAt!.getTime() / DAY)}`);
    expect(evaluateExpiringSoonReminder(listing({ status: 'PAUSED' }), NOW)).toEqual({
      shouldNotify: false,
      dedupKey: null,
    });
    expect(evaluateExpiringSoonReminder(listing({ expiresAt: null }), NOW).shouldNotify).toBe(false);
    expect(evaluateExpiringSoonReminder(listing({ expiresAt: at(-1) }), NOW).shouldNotify).toBe(false);
    expect(evaluateExpiringSoonReminder(listing({ expiresAt: at(5 * DAY) }), NOW).shouldNotify).toBe(false);
    expect(codeOf(() => evaluateExpiringSoonReminder(l, new Date('x')))).toBe('VALIDATION_ERROR');
  });
});

describe('createListingDraft', () => {
  const input = {
    id: 'lst-9',
    sellerId: 'seller-1',
    modeKey: 'electronics',
    categoryKey: 'electronics.phones',
    listingType: 'SALE' as const,
    title: '  Phone  ',
    description: '  desc ',
    priceInr: 500,
    condition: 'GOOD' as const,
    exactLat: 8.5,
    exactLng: 76.9,
  };

  it('creates a draft with defaults and no fuzz secret', () => {
    const res = createListingDraft(input, userCtx());
    expect(res.state).toMatchObject({
      status: 'DRAFT',
      title: 'Phone',
      description: 'desc',
      negotiable: true,
      locationPrecision: 'APPROXIMATE',
      publicLat: 8.5,
      publicLng: 76.9,
      readyImageCount: 0,
      version: 1,
      fuzzEpoch: 0,
    });
    expect(res.events[0]?.type).toBe('ListingDraftCreated');
    expect(res.events[0]?.requestId).toBeUndefined();
    expect(res.effects).toEqual([]);
    expect(res.nextState).toBe(res.state);
  });

  it('fuzzes public location with a secret and honours optional inputs', () => {
    const res = createListingDraft(
      {
        ...input,
        fuzzSecret: SECRET,
        negotiable: false,
        readyImageCount: 3,
        attributes: { a: 1 },
        currentDraftCount: MAX_DRAFT_LISTINGS_PER_USER - 1,
      },
      userCtx({ requestId: 'r1' }),
    );
    expect(res.state.publicLat).not.toBe(8.5);
    expect(res.state.negotiable).toBe(false);
    expect(res.state.readyImageCount).toBe(3);
    expect(res.state.attributes).toEqual({ a: 1 });
    expect(res.events[0]?.requestId).toBe('r1');
  });

  it('uses exact coordinates for EXACT precision and non-negotiable giveaways', () => {
    const res = createListingDraft(
      { ...input, listingType: 'GIVEAWAY', priceInr: 0, locationPrecision: 'EXACT', fuzzSecret: SECRET },
      userCtx(),
    );
    expect(res.state.publicLat).toBe(8.5);
    expect(res.state.negotiable).toBe(false);
  });

  it('validates attributes against category schema', () => {
    const ok = createListingDraft(
      { ...input, attributes: { brand: 'Acme' }, categorySchema: schemaFor() },
      userCtx(),
    );
    expect(ok.state.attributes).toEqual({ brand: 'Acme' });
    // Missing required attributes are fine in a draft; PUBLISH enforces them.
    expect(
      createListingDraft({ ...input, categorySchema: schemaFor() }, userCtx()).state.attributes,
    ).toEqual({});
    expect(
      createListingDraft(
        { ...input, condition: null, categorySchema: schemaFor({ requiresCondition: false, fields: [] }) },
        userCtx(),
      ).state.condition,
    ).toBeNull();
  });

  it('creates real-estate drafts', () => {
    const res = createListingDraft(
      {
        ...input,
        modeKey: 'real_estate',
        categoryKey: 'real_estate.flats',
        listingType: 'RENT',
        condition: null,
      },
      userCtx(),
    );
    expect(res.state.condition).toBeNull();
  });

  it('rejects invalid inputs', () => {
    expect(codeOf(() => createListingDraft(input, { ...userCtx(), now: new Date('x') }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => createListingDraft(input, { now: NOW }))).toBe('FORBIDDEN');
    expect(codeOf(() => createListingDraft(input, userCtx({ status: 'SUSPENDED' })))).toBe('FORBIDDEN');
    expect(codeOf(() => createListingDraft(input, userCtx({ userId: 'other' })))).toBe('FORBIDDEN');
    expect(
      codeOf(() => createListingDraft({ ...input, currentDraftCount: MAX_DRAFT_LISTINGS_PER_USER }, userCtx())),
    ).toBe('QUOTA_EXCEEDED');
    expect(codeOf(() => createListingDraft({ ...input, title: '   ' }, userCtx()))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => createListingDraft({ ...input, priceInr: -1 }, userCtx()))).toBe('VALIDATION_ERROR');
    expect(createListingDraft({ ...input, condition: null, priceInr: 0 }, userCtx()).state.priceInr).toBe(0);
    expect(codeOf(() => createListingDraft({ ...input, exactLat: 999 }, userCtx()))).toBe('VALIDATION_ERROR');
  });
});

describe('transitionListing EDIT', () => {
  it('guards owner, editability, and invalid clock', () => {
    expect(codeOf(() => edit(listing(), {}, { ...userCtx(), now: new Date('x') }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => edit(listing(), {}, userCtx({ userId: 'other' })))).toBe('FORBIDDEN');
    expect(codeOf(() => edit(listing(), {}, { now: NOW }))).toBe('FORBIDDEN');
    expect(codeOf(() => edit(listing({ status: 'SOLD' }), {}))).toBe('LISTING_NOT_EDITABLE');
    expect(codeOf(() => edit(listing({ status: 'REMOVED' }), {}))).toBe('LISTING_NOT_EDITABLE');
  });

  it('validates edited fields', () => {
    expect(codeOf(() => edit(listing(), { categoryKey: 'electronics.laptops' }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => edit(listing(), { attributesValid: false }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => edit(listing(), { title: '  ' }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => edit(listing(), { priceInr: 0 }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => edit(listing(), { condition: null }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => edit(listing(), { readyImageCount: 0 }))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => edit(listing({ status: 'PAUSED' }), { readyImageCount: 0 }))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => edit(listing({ status: 'RESERVED' }), { readyImageCount: 0 }))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => edit(listing(), { exactLat: 100 }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => edit(listing({ attributes: {} }), { categorySchema: schemaFor() }))).toBe('VALIDATION_ERROR');
  });

  it('allows category change on unpublished drafts and edits content', () => {
    const res = edit(draft(), {
      categoryKey: 'electronics.laptops',
      title: ' New ',
      description: ' d ',
      listingType: 'GIVEAWAY',
      priceInr: 0,
      negotiable: false,
      condition: 'NEW',
      attributes: { extra: 1 },
      readyImageCount: 0,
    });
    expect(res.state).toMatchObject({
      categoryKey: 'electronics.laptops',
      title: 'New',
      description: 'd',
      listingType: 'GIVEAWAY',
      negotiable: false,
      condition: 'NEW',
      readyImageCount: 0,
      status: 'DRAFT',
      version: 4,
    });
    expect(res.state.attributes).toEqual({ brand: 'Acme', extra: 1 });
    // same categoryKey on published listing is fine
    expect(() => edit(listing(), { categoryKey: 'electronics.phones' })).not.toThrow();
  });

  it('sanitizes attributes with a schema', () => {
    const res = edit(listing(), {
      attributes: { brand: 'Other' },
      categorySchema: schemaFor(),
      condition: 'FAIR',
    });
    expect(res.state.attributes).toEqual({ brand: 'Other' });
  });

  it('handles location and precision updates', () => {
    // move with fuzz secret
    const moved = edit(listing(), { exactLat: 8.62, fuzzSecret: SECRET });
    expect(moved.state.fuzzEpoch).toBe(1);
    expect(moved.state.exactLat).toBe(8.62);
    expect(moved.state.publicLat).not.toBe(8.5601);
    expect(moved.effects).toContainEqual({
      kind: 'ENQUEUE_QUEUE',
      queue: 'alerts.match',
      listingId: 'lst-1',
      trigger: 'LOCATION_CHANGED',
    });
    // move without fuzz secret keeps public location
    const noSecret = edit(listing(), { exactLng: 76.8755 });
    expect(noSecret.state.publicLat).toBe(8.5601);
    expect(noSecret.state.exactLng).toBe(76.8755);
    expect(noSecret.effects.some((e) => e.kind === 'ENQUEUE_QUEUE' && e.trigger === 'LOCATION_CHANGED')).toBe(false);
    // switch to EXACT
    const exact = edit(listing(), { locationPrecision: 'EXACT' });
    expect(exact.state).toMatchObject({ publicLat: 8.5581, publicLng: 76.8754, locationPrecision: 'EXACT' });
    expect(exact.events.map((e) => e.type)).toContain('LocationPrecisionChanged');
    expect(exact.effects).toContainEqual({
      kind: 'ENQUEUE_QUEUE',
      queue: 'alerts.match',
      listingId: 'lst-1',
      trigger: 'LOCATION_CHANGED',
    });
    // back to APPROXIMATE rotates epoch
    const back = edit(listing({ locationPrecision: 'EXACT' }), { locationPrecision: 'APPROXIMATE', fuzzSecret: SECRET });
    expect(back.state.fuzzEpoch).toBe(1);
    // unchanged precision, no change
    const same = edit(listing(), {});
    expect(same.events.map((e) => e.type)).toEqual(['ListingUpdated']);
    expect(same.state.fuzzEpoch).toBe(0);
  });

  it('reopens rejected listings as draft', () => {
    const res = edit(listing({ status: 'REJECTED' }), { title: 'Better' });
    expect(res.state.status).toBe('DRAFT');
    expect(res.events.map((e) => e.type)).toEqual(['ListingReopenedAsDraft', 'ListingUpdated']);
  });

  it('quarantines ACTIVE listings on prohibited precheck hit', () => {
    const res = edit(listing({ riskScore: 10 }), { prohibitedPrecheckHit: true });
    expect(res.state).toMatchObject({ status: 'PENDING_REVIEW', riskScore: 80, riskLevel: 'HIGH' });
    expect(res.events.map((e) => e.type)).toContain('ListingQuarantined');
    expect(res.effects).toContainEqual({ kind: 'EMIT_SOCKET_STATUS_CHANGED', listingId: 'lst-1', status: 'PENDING_REVIEW' });
    // higher risk score preserved
    expect(edit(listing({ riskScore: 95 }), { prohibitedPrecheckHit: true }).state.riskScore).toBe(95);
    // precheck hit ignored for non ACTIVE
    expect(edit(listing({ status: 'PAUSED' }), { prohibitedPrecheckHit: true }).state.status).toBe('PAUSED');
  });

  it('enqueues ACTIVE re-processing, price history and price-drop alerts', () => {
    const drop = edit(listing(), { priceInr: 500 });
    expect(drop.events.map((e) => e.type)).toEqual(['ListingUpdated', 'ListingPriceDropped']);
    expect(drop.effects).toContainEqual({
      kind: 'RECORD_PRICE_HISTORY',
      listingId: 'lst-1',
      oldPriceInr: 1000,
      newPriceInr: 500,
    });
    expect(drop.effects).toContainEqual({
      kind: 'ENQUEUE_QUEUE',
      queue: 'alerts.match',
      listingId: 'lst-1',
      trigger: 'PRICE_DROP',
    });
    const raise = edit(listing(), { priceInr: 2000 });
    expect(raise.events.map((e) => e.type)).toEqual(['ListingUpdated']);
    expect(raise.effects.map((e) => e.kind)).toContain('RECORD_PRICE_HISTORY');
    expect(raise.effects).toContainEqual({ kind: 'ENQUEUE_QUEUE', queue: 'listing.embed', listingId: 'lst-1' });
    // draft price change: no history, no queues
    const d = edit(draft(), { priceInr: 2000 });
    expect(d.effects).toEqual([{ kind: 'BUST_LISTING_CACHE', listingId: 'lst-1' }]);
    // paused: no embedding queues
    expect(edit(listing({ status: 'PAUSED' }), { title: 'x' }).effects).toEqual([
      { kind: 'BUST_LISTING_CACHE', listingId: 'lst-1' },
    ]);
  });
});

describe('transitionListing PUBLISH', () => {
  const publish = (l: ListingSnapshot, q: Partial<typeof quota> & Record<string, unknown> = {}, ctx = userCtx()) =>
    transitionListing(l, { type: 'PUBLISH', quota: { ...quota, ...q } }, ctx);

  it('publishes to ACTIVE', () => {
    const res = publish(draft());
    expect(res.state).toMatchObject({ status: 'ACTIVE', version: 4, riskLevel: 'LOW' });
    expect(res.state.publishedAt).toEqual(NOW);
    expect(res.state.expiresAt).toEqual(at(30 * DAY));
    expect(res.events[0]?.type).toBe('ListingPublished');
    expect(res.effects).toHaveLength(6);
  });

  it('keeps existing publishedAt, uses 60-day validity for real estate and validates schema', () => {
    const prior = at(-5 * DAY);
    const res = publish(
      draft({ publishedAt: prior, modeKey: 'real_estate', categoryKey: 'real_estate.flats', condition: null }),
      { activeListingsCount: 1 },
    );
    expect(res.state.publishedAt).toEqual(prior);
    expect(res.state.expiresAt).toEqual(at(60 * DAY));
    const withSchema = publish(draft(), { categorySchema: schemaFor() });
    expect(withSchema.state.attributes).toEqual({ brand: 'Acme' });
    expect(codeOf(() => publish(draft({ attributes: {} }), { categorySchema: schemaFor() }))).toBe('VALIDATION_ERROR');
    // categorySchema.requiresCondition false allows null condition
    expect(
      publish(draft({ condition: null }), { categorySchema: schemaFor({ requiresCondition: false }) }).state.status,
    ).toBe('ACTIVE');
  });

  it('holds listings for review', () => {
    const mandatory = publish(draft(), { requiresMandatoryReview: true });
    expect(mandatory.state.status).toBe('PENDING_REVIEW');
    expect(mandatory.events[0]).toMatchObject({
      type: 'ListingHeldForReview',
      payload: { reason: 'MANDATORY_POLICY_REVIEW' },
    });
    expect(mandatory.effects).toHaveLength(3);
    expect(publish(draft({ modeKey: 'pets' })).events[0]).toMatchObject({ payload: { reason: 'PETS_MANDATORY_REVIEW' } });
    const risky = publish(draft(), { prePublishRiskScore: 85 });
    expect(risky.events[0]).toMatchObject({ payload: { reason: 'HIGH_RISK_PRECHECK' } });
    expect(risky.state).toMatchObject({ riskScore: 85, riskLevel: 'HIGH' });
    expect(publish(draft({ riskScore: 90 })).state.status).toBe('PENDING_REVIEW');
    expect(publish(draft(), { prePublishRiskScore: 45 }).state).toMatchObject({ riskLevel: 'MEDIUM', status: 'ACTIVE' });
  });

  it('enforces quotas with tier, pro and custom limits', () => {
    expect(codeOf(() => publish(draft(), { activeListingsCount: 20 }))).toBe('QUOTA_EXCEEDED');
    expect(() => publish(draft(), { activeListingsCount: 20, quotaTier: 'PRO' })).not.toThrow();
    expect(() => publish(draft(), { activeListingsCount: 20 }, userCtx({ isPro: true }))).not.toThrow();
    expect(codeOf(() => publish(draft(), { activeListingsCount: 3, activeListingsLimit: 3 }))).toBe('QUOTA_EXCEEDED');
    // new account velocity
    const young = userCtx({ accountCreatedAt: at(-HOUR) });
    expect(codeOf(() => publish(draft(), { publishesInLast24h: 3 }, young))).toBe('QUOTA_EXCEEDED');
    expect(() => publish(draft(), { publishesInLast24h: 1 }, young)).not.toThrow();
    expect(() => publish(draft(), {}, young)).not.toThrow();
    expect(() => publish(draft(), { publishesInLast24h: 5 })).not.toThrow();
  });

  it('rejects invalid publish attempts', () => {
    expect(codeOf(() => publish(draft(), {}, userCtx({ userId: 'other' })))).toBe('FORBIDDEN');
    expect(codeOf(() => publish(listing()))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => publish(draft(), {}, userCtx({ phoneVerified: false })))).toBe('FORBIDDEN');
    expect(codeOf(() => publish(draft({ priceInr: 0 })))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => publish(draft({ condition: null })))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => publish(draft(), { schemaValid: false }))).toBe('VALIDATION_ERROR');
    expect(() => publish(draft(), { schemaValid: true })).not.toThrow();
    expect(codeOf(() => publish(draft({ readyImageCount: 0 })))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => publish(draft(), { inServiceBoundary: false }))).toBe('FORBIDDEN');
  });
});

describe('transitionListing PAUSE / RESUME', () => {
  const pause = (l: ListingSnapshot, hasAcceptedOffer?: boolean, ctx = userCtx()) =>
    transitionListing(l, { type: 'PAUSE', ...(hasAcceptedOffer !== undefined ? { hasAcceptedOffer } : {}) }, ctx);
  const resume = (l: ListingSnapshot, extra: Record<string, unknown> = {}, ctx = userCtx()) =>
    transitionListing(l, { type: 'RESUME', activeListingsCount: 0, ...extra }, ctx);

  it('pauses ACTIVE listings preserving expiry', () => {
    const l = listing();
    const res = pause(l, false);
    expect(res.state.status).toBe('PAUSED');
    expect(res.state.expiresAt).toEqual(l.expiresAt);
    expect(res.events[0]?.type).toBe('ListingPaused');
    expect(pause(l).state.status).toBe('PAUSED');
  });

  it('rejects invalid pause', () => {
    expect(codeOf(() => pause(listing({ status: 'DRAFT' })))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => pause(listing(), true))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => pause(listing({ reservedOfferId: 'o1' })))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => pause(listing(), false, userCtx({ userId: 'z' })))).toBe('FORBIDDEN');
  });

  it('resumes PAUSED listings', () => {
    const res = resume(listing({ status: 'PAUSED' }));
    expect(res.state.status).toBe('ACTIVE');
    expect(res.events[0]?.type).toBe('ListingResumed');
    expect(
      resume(listing({ status: 'PAUSED' }), { activeListingsCount: 50, quotaTier: 'PRO', activeListingsLimit: 100 }).state
        .status,
    ).toBe('ACTIVE');
    expect(() => resume(listing({ status: 'PAUSED' }), { activeListingsCount: 50 }, userCtx({ isPro: true }))).not.toThrow();
  });

  it('rejects invalid resume', () => {
    expect(codeOf(() => resume(listing()))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => resume(listing({ status: 'PAUSED', expiresAt: null })))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => resume(listing({ status: 'PAUSED', expiresAt: NOW })))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => resume(listing({ status: 'PAUSED', readyImageCount: 0 })))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => resume(listing({ status: 'PAUSED' }), { activeListingsCount: 20 }))).toBe('QUOTA_EXCEEDED');
    expect(codeOf(() => resume(listing({ status: 'PAUSED' }), {}, userCtx({ userId: 'z' })))).toBe('FORBIDDEN');
  });
});

describe('transitionListing RESERVE / RELEASE / MARK_SOLD', () => {
  it('reserves as owner and as system worker', () => {
    const owner = transitionListing(listing(), { type: 'RESERVE' }, userCtx());
    expect(owner.state).toMatchObject({ status: 'RESERVED', reservedOfferId: null });
    expect(owner.state.reservedUntil).toEqual(at(48 * HOUR));
    expect(owner.events[0]?.actorId).toBe('seller-1');
    expect(owner.effects).toHaveLength(2);

    const sys = transitionListing(listing(), { type: 'RESERVE', hours: 1, acceptedOfferId: 'o1' }, systemCtx());
    expect(sys.state).toMatchObject({ reservedOfferId: 'o1' });
    expect(sys.state.reservedUntil).toEqual(at(HOUR));
    expect(sys.events[0]?.actorId).toBeUndefined();
    expect(sys.events[0]).toMatchObject({ payload: { acceptedOfferId: 'o1' } });
    expect(sys.effects).toContainEqual({ kind: 'DECLINE_OPEN_OFFERS', listingId: 'lst-1', exceptOfferId: 'o1' });
  });

  it('rejects invalid reserve', () => {
    expect(codeOf(() => transitionListing(listing(), { type: 'RESERVE' }, userCtx({ userId: 'z' })))).toBe('FORBIDDEN');
    expect(codeOf(() => transitionListing(listing({ status: 'PAUSED' }), { type: 'RESERVE' }, userCtx()))).toBe(
      'INVALID_STATE_TRANSITION',
    );
    for (const hours of [0, 73, 1.5]) {
      expect(codeOf(() => transitionListing(listing(), { type: 'RESERVE', hours }, userCtx()))).toBe('VALIDATION_ERROR');
    }
    expect(transitionListing(listing(), { type: 'RESERVE', hours: 72 }, userCtx()).state.status).toBe('RESERVED');
  });

  it('releases reservations', () => {
    const l = listing({ status: 'RESERVED', reservedUntil: at(HOUR), reservedOfferId: 'o1' });
    const res = transitionListing(l, { type: 'RELEASE_RESERVATION' }, userCtx());
    expect(res.state).toMatchObject({ status: 'ACTIVE', reservedUntil: null, reservedOfferId: null });
    expect(res.effects.map((e) => e.kind)).toContain('CANCEL_RESERVED_DEAL_CONVERSATION');
    expect(
      transitionListing(listing({ status: 'RESERVED', expiresAt: null }), { type: 'RELEASE_RESERVATION' }, userCtx()).state
        .status,
    ).toBe('ACTIVE');
    expect(codeOf(() => transitionListing(listing(), { type: 'RELEASE_RESERVATION' }, userCtx()))).toBe(
      'INVALID_STATE_TRANSITION',
    );
    expect(
      codeOf(() =>
        transitionListing(listing({ status: 'RESERVED', expiresAt: at(-1) }), { type: 'RELEASE_RESERVATION' }, userCtx()),
      ),
    ).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => transitionListing(l, { type: 'RELEASE_RESERVATION' }, userCtx({ userId: 'z' })))).toBe('FORBIDDEN');
  });

  it('marks sold from ACTIVE and RESERVED', () => {
    const a = transitionListing(listing(), { type: 'MARK_SOLD' }, userCtx());
    expect(a.state).toMatchObject({ status: 'SOLD', soldAt: NOW, boostPlan: null });
    expect(a.effects).toHaveLength(6);
    expect(a.effects).toContainEqual({ kind: 'CANCEL_OPEN_VISITS', listingId: 'lst-1' });
    const b = transitionListing(
      listing({ status: 'RESERVED' }),
      { type: 'MARK_SOLD', buyerConversationId: 'c1' },
      userCtx(),
    );
    expect(b.effects).toContainEqual({ kind: 'COMPLETE_DEAL_CONVERSATION', conversationId: 'c1' });
    expect(b.effects).toContainEqual({ kind: 'CANCEL_OPEN_VISITS', listingId: 'lst-1', exceptConversationId: 'c1' });
    expect(b.events[0]).toMatchObject({ payload: { buyerConversationId: 'c1' } });
    expect(codeOf(() => transitionListing(listing({ status: 'PAUSED' }), { type: 'MARK_SOLD' }, userCtx()))).toBe(
      'INVALID_STATE_TRANSITION',
    );
    expect(codeOf(() => transitionListing(listing(), { type: 'MARK_SOLD' }, userCtx({ userId: 'z' })))).toBe('FORBIDDEN');
  });
});

describe('transitionListing RENEW / EXPIRE', () => {
  const renew = (l: ListingSnapshot, extra: Record<string, unknown> = {}, ctx = userCtx()) =>
    transitionListing(l, { type: 'RENEW', activeListingsCount: 0, ...extra }, ctx);

  it('renews ACTIVE listings near expiry anchoring on expiresAt', () => {
    const l = listing({ expiresAt: at(3 * DAY) });
    const res = renew(l, { activeListingsCount: 999 });
    expect(res.state.status).toBe('ACTIVE');
    expect(res.state.expiresAt).toEqual(at(33 * DAY));
    expect(res.events[0]?.type).toBe('ListingRenewed');
    expect(res.effects).toHaveLength(4);
  });

  it('renews EXPIRED listings anchoring on now and consuming quota', () => {
    const res = renew(listing({ status: 'EXPIRED', expiresAt: at(-2 * DAY) }), {
      activeListingsCount: 100,
      quotaTier: 'PRO',
      activeListingsLimit: 150,
    });
    expect(res.state.expiresAt).toEqual(at(30 * DAY));
    expect(renew(listing({ status: 'EXPIRED', expiresAt: null }), {}, userCtx({ isPro: true })).state.expiresAt).toEqual(
      at(30 * DAY),
    );
    expect(codeOf(() => renew(listing({ status: 'EXPIRED' }), { activeListingsCount: 20 }))).toBe('QUOTA_EXCEEDED');
  });

  it('rejects ineligible renewals', () => {
    expect(codeOf(() => renew(listing()))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => renew(listing({ status: 'SOLD' })))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => renew(listing({ status: 'EXPIRED', deletedAt: NOW })))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => renew(listing({ status: 'EXPIRED', readyImageCount: 0 })))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => renew(listing({ status: 'EXPIRED' }), {}, userCtx({ userId: 'z' })))).toBe('FORBIDDEN');
  });

  it('expires listings via SYSTEM_WORKER only', () => {
    for (const status of ['ACTIVE', 'PAUSED', 'RESERVED'] as ListingStatus[]) {
      const res = transitionListing(
        listing({ status, expiresAt: NOW, reservedUntil: at(HOUR), reservedOfferId: 'o' }),
        { type: 'EXPIRE' },
        systemCtx(),
      );
      expect(res.state).toMatchObject({ status: 'EXPIRED', reservedUntil: null, reservedOfferId: null });
    }
    const l = listing({ expiresAt: at(-1) });
    expect(codeOf(() => transitionListing(l, { type: 'EXPIRE' }, userCtx()))).toBe('FORBIDDEN');
    expect(codeOf(() => transitionListing(listing({ status: 'DRAFT', expiresAt: at(-1) }), { type: 'EXPIRE' }, systemCtx()))).toBe(
      'INVALID_STATE_TRANSITION',
    );
    expect(codeOf(() => transitionListing(listing({ expiresAt: null }), { type: 'EXPIRE' }, systemCtx()))).toBe(
      'INVALID_STATE_TRANSITION',
    );
    expect(codeOf(() => transitionListing(listing({ expiresAt: at(1) }), { type: 'EXPIRE' }, systemCtx()))).toBe(
      'INVALID_STATE_TRANSITION',
    );
  });
});

describe('transitionListing AUTO_QUARANTINE', () => {
  const quarantine = (l: ListingSnapshot, riskScore: number, verifiedReports24h?: number, ctx = systemCtx()) =>
    transitionListing(
      l,
      {
        type: 'AUTO_QUARANTINE',
        reason: 'SPAM',
        riskScore,
        ...(verifiedReports24h !== undefined ? { verifiedReports24h } : {}),
      },
      ctx,
    );

  it('quarantines on high risk or verified reports', () => {
    const a = quarantine(listing(), 85);
    expect(a.state).toMatchObject({ status: 'PENDING_REVIEW', riskScore: 85, riskLevel: 'HIGH' });
    expect(a.events[0]?.type).toBe('ListingQuarantined');
    expect(quarantine(listing({ riskScore: 20 }), 10, 3).state.riskScore).toBe(80);
    expect(quarantine(listing({ riskScore: 20 }), 500).state.riskScore).toBe(100);
    expect(quarantine(listing({ riskScore: 95 }), 81).state.riskScore).toBe(95);
  });

  it('rejects invalid quarantines', () => {
    expect(codeOf(() => quarantine(listing(), 90, 0, userCtx()))).toBe('FORBIDDEN');
    expect(codeOf(() => quarantine(listing({ status: 'PAUSED' }), 90))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => quarantine(listing(), 79, 2))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => quarantine(listing(), 79))).toBe('INVALID_STATE_TRANSITION');
  });
});

describe('transitionListing MODERATE / REMOVE', () => {
  const moderate = (
    l: ListingSnapshot,
    action: 'APPROVE' | 'REJECT' | 'REMOVE' | 'RESTORE',
    extra: { reasonCode?: string; sellerStatus?: 'ACTIVE' | 'SUSPENDED' } = {},
    ctx = modCtx(),
  ) =>
    transitionListing(
      l,
      {
        type: 'MODERATE',
        action,
        reasonCode: extra.reasonCode ?? ' POLICY ',
        ...(extra.sellerStatus !== undefined ? { sellerStatus: extra.sellerStatus } : {}),
      },
      ctx,
    );

  it('guards moderator access and reason code', () => {
    expect(codeOf(() => moderate(listing(), 'APPROVE', {}, userCtx()))).toBe('FORBIDDEN');
    expect(codeOf(() => moderate(listing(), 'APPROVE', {}, modCtx('USER')))).toBe('FORBIDDEN');
    expect(codeOf(() => moderate(listing(), 'APPROVE', { reasonCode: '  ' }))).toBe('VALIDATION_ERROR');
  });

  it('approves pending listings', () => {
    const l = listing({ status: 'PENDING_REVIEW', riskScore: 90, riskLevel: 'HIGH', expiresAt: at(DAY), publishedAt: null });
    const res = moderate(l, 'APPROVE', {}, modCtx('ADMIN'));
    expect(res.state).toMatchObject({ status: 'ACTIVE', riskScore: 0, riskLevel: 'LOW' });
    expect(res.state.publishedAt).toEqual(NOW);
    expect(res.state.expiresAt).toEqual(l.expiresAt);
    expect(res.effects).toContainEqual({
      kind: 'RECORD_MODERATION_ACTION',
      targetListingId: 'lst-1',
      moderatorId: 'mod-1',
      actionType: 'APPROVE',
      reasonCode: 'POLICY',
    });
    const fresh = moderate(
      listing({ status: 'PENDING_REVIEW', riskScore: 45, riskLevel: 'MEDIUM', expiresAt: null }),
      'APPROVE',
    );
    expect(fresh.state).toMatchObject({ riskScore: 45, riskLevel: 'MEDIUM' });
    expect(fresh.state.expiresAt).toEqual(at(30 * DAY));
    const stale = moderate(listing({ status: 'PENDING_REVIEW', expiresAt: at(-DAY) }), 'APPROVE');
    expect(stale.state.expiresAt).toEqual(at(30 * DAY));
    expect(codeOf(() => moderate(listing(), 'APPROVE'))).toBe('INVALID_STATE_TRANSITION');
  });

  it('rejects pending listings', () => {
    const res = moderate(listing({ status: 'PENDING_REVIEW' }), 'REJECT');
    expect(res.state.status).toBe('REJECTED');
    expect(res.events[0]).toMatchObject({ type: 'ListingRejected', payload: { reasonCode: 'POLICY' } });
    expect(codeOf(() => moderate(listing(), 'REJECT'))).toBe('INVALID_STATE_TRANSITION');
  });

  it('removes and restores listings', () => {
    const removed = moderate(
      listing({ status: 'RESERVED', reservedUntil: at(HOUR), reservedOfferId: 'o', boostPlan: null }),
      'REMOVE',
    );
    expect(removed.state).toMatchObject({ status: 'REMOVED', deletedAt: NOW, reservedUntil: null });
    expect(removed.effects).toHaveLength(7);
    expect(codeOf(() => moderate(listing({ status: 'REMOVED' }), 'REMOVE'))).toBe('INVALID_STATE_TRANSITION');

    const active = moderate(listing({ status: 'REMOVED', deletedAt: NOW }), 'RESTORE');
    expect(active.state).toMatchObject({ status: 'ACTIVE', deletedAt: null });
    expect(moderate(listing({ status: 'REMOVED' }), 'RESTORE', { sellerStatus: 'ACTIVE' }).state.status).toBe('ACTIVE');
    expect(moderate(listing({ status: 'REMOVED', expiresAt: null }), 'RESTORE').state.status).toBe('DRAFT');
    expect(moderate(listing({ status: 'REMOVED', expiresAt: at(-1) }), 'RESTORE').state.status).toBe('DRAFT');
    expect(moderate(listing({ status: 'REMOVED', readyImageCount: 0 }), 'RESTORE').state.status).toBe('DRAFT');
    expect(codeOf(() => moderate(listing(), 'RESTORE'))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => moderate(listing({ status: 'REMOVED' }), 'RESTORE', { sellerStatus: 'SUSPENDED' }))).toBe(
      'INVALID_STATE_TRANSITION',
    );
  });

  it('owner REMOVE', () => {
    const res = transitionListing(listing({ boostedUntil: at(DAY), boostPlan: 'BASIC' as never }), { type: 'REMOVE' }, userCtx());
    expect(res.state).toMatchObject({ status: 'REMOVED', deletedAt: NOW, boostedUntil: null, boostPlan: null });
    expect(res.events[0]).toMatchObject({ payload: { byModerator: false } });
    expect(codeOf(() => transitionListing(listing({ status: 'SOLD' }), { type: 'REMOVE' }, userCtx()))).toBe(
      'LISTING_NOT_EDITABLE',
    );
    expect(codeOf(() => transitionListing(listing({ status: 'REMOVED' }), { type: 'REMOVE' }, userCtx()))).toBe(
      'INVALID_STATE_TRANSITION',
    );
    expect(codeOf(() => transitionListing(listing(), { type: 'REMOVE' }, userCtx({ userId: 'z' })))).toBe('FORBIDDEN');
  });
});

describe('transitionListing requestId propagation', () => {
  it('propagates requestId on every event-producing transition', () => {
    const r = 'req-42';
    const results = [
      createListingDraft(
        {
          id: 'n',
          sellerId: 'seller-1',
          modeKey: 'electronics',
          categoryKey: 'electronics.phones',
          listingType: 'SALE',
          title: 't',
          description: 'd',
          priceInr: 5,
          condition: 'NEW',
          exactLat: 1,
          exactLng: 1,
        },
        userCtx({ requestId: r }),
      ),
      edit(listing({ status: 'REJECTED' }), { priceInr: 1, locationPrecision: 'EXACT' }, userCtx({ requestId: r })),
      edit(listing(), { prohibitedPrecheckHit: true }, userCtx({ requestId: r })),
      edit(listing(), { priceInr: 100 }, userCtx({ requestId: r })),
      transitionListing(draft(), { type: 'PUBLISH', quota }, userCtx({ requestId: r })),
      transitionListing(draft(), { type: 'PUBLISH', quota: { ...quota, requiresMandatoryReview: true } }, userCtx({ requestId: r })),
      transitionListing(listing(), { type: 'PAUSE' }, userCtx({ requestId: r })),
      transitionListing(listing({ status: 'PAUSED' }), { type: 'RESUME', activeListingsCount: 0 }, userCtx({ requestId: r })),
      transitionListing(listing(), { type: 'RESERVE' }, { ...systemCtx(r) }),
      transitionListing(listing({ status: 'RESERVED' }), { type: 'RELEASE_RESERVATION' }, userCtx({ requestId: r })),
      transitionListing(listing(), { type: 'MARK_SOLD' }, userCtx({ requestId: r })),
      transitionListing(listing({ status: 'EXPIRED' }), { type: 'RENEW', activeListingsCount: 0 }, userCtx({ requestId: r })),
      transitionListing(listing({ expiresAt: NOW }), { type: 'EXPIRE' }, systemCtx(r)),
      transitionListing(listing(), { type: 'AUTO_QUARANTINE', reason: 'x', riskScore: 99 }, systemCtx(r)),
      transitionListing(listing({ status: 'PENDING_REVIEW' }), { type: 'MODERATE', action: 'APPROVE', reasonCode: 'a' }, modCtx('MODERATOR', r)),
      transitionListing(listing({ status: 'PENDING_REVIEW' }), { type: 'MODERATE', action: 'REJECT', reasonCode: 'a' }, modCtx('MODERATOR', r)),
      transitionListing(listing(), { type: 'MODERATE', action: 'REMOVE', reasonCode: 'a' }, modCtx('MODERATOR', r)),
      transitionListing(listing({ status: 'REMOVED' }), { type: 'MODERATE', action: 'RESTORE', reasonCode: 'a' }, modCtx('MODERATOR', r)),
      transitionListing(listing(), { type: 'REMOVE' }, userCtx({ requestId: r })),
    ];
    for (const res of results) {
      expect(res.events.length).toBeGreaterThan(0);
      for (const event of res.events) {
        expect(event.requestId).toBe(r);
      }
      expect(Object.isFrozen(res)).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// Media
// ---------------------------------------------------------------------------

function media(overrides: Partial<MediaSnapshot> = {}): MediaSnapshot {
  return {
    id: 'm1',
    ownerId: 'seller-1',
    listingId: 'lst-1',
    purpose: 'LISTING',
    type: 'IMAGE',
    status: 'UPLOADING',
    mimeType: 'image/jpeg',
    sizeBytes: 1000,
    sortOrder: 0,
    objectKeyRaw: 'raw/m1',
    urlThumb: null,
    urlCard: null,
    urlFull: null,
    width: null,
    height: null,
    durationS: null,
    blurhash: null,
    phash: null,
    takenInApp: false,
    capturedAt: null,
    rejectionReason: null,
    createdAt: at(-HOUR),
    updatedAt: at(-HOUR),
    ...overrides,
  };
}

const processed = {
  detectedMagicMimeType: 'image/jpeg',
  urlThumb: 't',
  urlCard: 'c',
  urlFull: 'f',
  width: 1000,
  height: 800,
};

function tm(m: MediaSnapshot, cmd: MediaCommand, ctx: MachineContext = userCtx()) {
  return transitionMedia(m, cmd, ctx);
}

describe('assertValidMediaFormatAndSize', () => {
  const img = { type: 'IMAGE' as const, sizeBytes: 100 };
  it('accepts and normalizes valid images', () => {
    expect(assertValidMediaFormatAndSize({ ...img, mimeType: ' Image/JPEG; charset=x ' })).toBe('image/jpeg');
    expect(assertValidMediaFormatAndSize({ ...img, mimeType: 'image/png', fileName: 'a.png' })).toBe('image/png');
  });

  it('rejects svg, bad mimes, and bad sizes', () => {
    expect(codeOf(() => assertValidMediaFormatAndSize({ ...img, mimeType: 'image/svg+xml' }))).toBe('UNSUPPORTED_MEDIA_TYPE');
    expect(codeOf(() => assertValidMediaFormatAndSize({ ...img, mimeType: 'image/svg' }))).toBe('UNSUPPORTED_MEDIA_TYPE');
    expect(codeOf(() => assertValidMediaFormatAndSize({ ...img, mimeType: 'image/png', fileName: ' X.SVG ' }))).toBe(
      'UNSUPPORTED_MEDIA_TYPE',
    );
    expect(codeOf(() => assertValidMediaFormatAndSize({ ...img, mimeType: 'image/png', fileName: 'x.svgz' }))).toBe(
      'UNSUPPORTED_MEDIA_TYPE',
    );
    expect(codeOf(() => assertValidMediaFormatAndSize({ ...img, mimeType: 'image/gif' }))).toBe('UNSUPPORTED_MEDIA_TYPE');
    expect(codeOf(() => assertValidMediaFormatAndSize({ ...img, mimeType: 'image/png', sizeBytes: 0 }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => assertValidMediaFormatAndSize({ ...img, mimeType: 'image/png', sizeBytes: 1.5 }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => assertValidMediaFormatAndSize({ ...img, mimeType: 'image/png', sizeBytes: 16 * 1024 * 1024 }))).toBe(
      'PAYLOAD_TOO_LARGE',
    );
  });

  it('handles videos', () => {
    const vid = { type: 'VIDEO' as const, mimeType: 'video/mp4', sizeBytes: 1000 };
    expect(codeOf(() => assertValidMediaFormatAndSize(vid))).toBe('VALIDATION_ERROR');
    expect(assertValidMediaFormatAndSize({ ...vid, videoUploadsEnabled: true })).toBe('video/mp4');
    expect(codeOf(() => assertValidMediaFormatAndSize({ ...vid, mimeType: 'video/webm', videoUploadsEnabled: true }))).toBe(
      'UNSUPPORTED_MEDIA_TYPE',
    );
    expect(codeOf(() => assertValidMediaFormatAndSize({ ...vid, sizeBytes: 101 * 1024 * 1024, videoUploadsEnabled: true }))).toBe(
      'PAYLOAD_TOO_LARGE',
    );
  });
});

describe('presignMediaUpload', () => {
  const base = { id: 'm1', ownerId: 'seller-1', mimeType: 'image/png', sizeBytes: 100, objectKeyRaw: ' raw/m1 ' };

  it('creates UPLOADING snapshots with defaults', () => {
    const res = presignMediaUpload(base, userCtx());
    expect(res.state).toMatchObject({
      status: 'UPLOADING',
      type: 'IMAGE',
      purpose: 'LISTING',
      listingId: null,
      sortOrder: 0,
      objectKeyRaw: 'raw/m1',
      takenInApp: false,
      mimeType: 'image/png',
    });
    expect(res.state.createdAt).toEqual(NOW);
    expect(res.events).toEqual([]);
  });

  it('honours optional inputs', () => {
    const res = presignMediaUpload(
      {
        ...base,
        listingId: 'lst-1',
        takenInApp: true,
        existingListingImageCount: 3,
        existingListingVideoCount: 0,
        fileName: 'a.png',
        videoUploadsEnabled: false,
      },
      userCtx(),
    );
    expect(res.state).toMatchObject({ listingId: 'lst-1', sortOrder: 3, takenInApp: true });
    expect(presignMediaUpload({ ...base, sortOrder: 7, existingListingImageCount: 3 }, userCtx()).state.sortOrder).toBe(7);
    const vid = presignMediaUpload(
      { ...base, type: 'VIDEO', mimeType: 'video/mp4', videoUploadsEnabled: true, existingListingVideoCount: 0 },
      userCtx(),
    );
    expect(vid.state.type).toBe('VIDEO');
    expect(
      presignMediaUpload({ ...base, purpose: 'SEARCH', existingListingImageCount: 99 }, userCtx()).state.purpose,
    ).toBe('SEARCH');
  });

  it('rejects invalid presigns', () => {
    expect(codeOf(() => presignMediaUpload(base, { ...userCtx(), now: new Date('x') }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => presignMediaUpload(base, userCtx({ userId: 'z' })))).toBe('FORBIDDEN');
    expect(codeOf(() => presignMediaUpload(base, { now: NOW }))).toBe('FORBIDDEN');
    expect(codeOf(() => presignMediaUpload({ ...base, mimeType: 'image/svg+xml' }, userCtx()))).toBe('UNSUPPORTED_MEDIA_TYPE');
    expect(codeOf(() => presignMediaUpload({ ...base, existingListingImageCount: 15 }, userCtx()))).toBe('CONFLICT');
    expect(
      codeOf(() =>
        presignMediaUpload(
          { ...base, type: 'VIDEO', mimeType: 'video/mp4', videoUploadsEnabled: true, existingListingVideoCount: 1 },
          userCtx(),
        ),
      ),
    ).toBe('CONFLICT');
    expect(codeOf(() => presignMediaUpload({ ...base, objectKeyRaw: '   ' }, userCtx()))).toBe('VALIDATION_ERROR');
  });
});

describe('transitionMedia', () => {
  it('rejects invalid clocks', () => {
    expect(codeOf(() => tm(media(), { type: 'RETRY_PROCESS' }, { now: new Date('x') }))).toBe('VALIDATION_ERROR');
  });

  it('COMPLETE_UPLOAD', () => {
    const a = tm(media(), { type: 'COMPLETE_UPLOAD', uploadedSizeBytes: 2048 });
    expect(a.state).toMatchObject({ status: 'PROCESSING', sizeBytes: 2048 });
    expect(a.effects).toEqual([{ kind: 'ENQUEUE_MEDIA_PROCESS', mediaId: 'm1', jobId: 'media:m1' }]);
    const b = tm(media(), { type: 'COMPLETE_UPLOAD', uploadedSizeBytes: 10, detectedMimeType: 'image/webp' });
    expect(b.state.status).toBe('PROCESSING');
    const v = tm(media({ type: 'VIDEO' }), { type: 'COMPLETE_UPLOAD', uploadedSizeBytes: 10, detectedMimeType: 'video/mp4' });
    expect(v.state.status).toBe('PROCESSING');
    expect(tm(media({ type: 'VIDEO' }), { type: 'COMPLETE_UPLOAD', uploadedSizeBytes: 100 * 1024 * 1024 }).state.status).toBe(
      'PROCESSING',
    );
    expect(codeOf(() => tm(media(), { type: 'COMPLETE_UPLOAD', uploadedSizeBytes: 10, detectedMimeType: 'image/svg+xml' }))).toBe(
      'UNSUPPORTED_MEDIA_TYPE',
    );
    expect(codeOf(() => tm(media(), { type: 'COMPLETE_UPLOAD', uploadedSizeBytes: 0 }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => tm(media(), { type: 'COMPLETE_UPLOAD', uploadedSizeBytes: 1.5 }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => tm(media(), { type: 'COMPLETE_UPLOAD', uploadedSizeBytes: 16 * 1024 * 1024 }))).toBe('PAYLOAD_TOO_LARGE');
    expect(codeOf(() => tm(media({ status: 'READY' }), { type: 'COMPLETE_UPLOAD', uploadedSizeBytes: 1 }))).toBe(
      'INVALID_STATE_TRANSITION',
    );
    expect(codeOf(() => tm(media(), { type: 'COMPLETE_UPLOAD', uploadedSizeBytes: 1 }, userCtx({ userId: 'z' })))).toBe('FORBIDDEN');
  });

  it('PROCESS_SUCCESS', () => {
    const m = media({ status: 'PROCESSING' });
    const res = tm(m, { type: 'PROCESS_SUCCESS', ...processed }, systemCtx());
    expect(res.state).toMatchObject({
      status: 'READY',
      width: 1000,
      durationS: null,
      blurhash: null,
      phash: null,
      capturedAt: null,
      rejectionReason: null,
    });
    expect(res.events[0]?.type).toBe('MediaProcessed');
    expect(res.events[0]?.requestId).toBeUndefined();
    expect(res.effects).toEqual([]);

    const full = tm(
      m,
      {
        type: 'PROCESS_SUCCESS',
        ...processed,
        durationS: 5,
        blurhash: 'bh',
        phash: 5n,
        capturedAt: NOW,
        parentListingStatus: 'ACTIVE',
      },
      systemCtx('rq'),
    );
    expect(full.state).toMatchObject({ blurhash: 'bh', phash: 5n, capturedAt: NOW, durationS: 5 });
    expect(full.events[0]?.requestId).toBe('rq');
    expect(full.effects).toEqual([{ kind: 'ENQUEUE_ACTIVE_LISTING_RESCAN', listingId: 'lst-1', mediaId: 'm1' }]);

    const noListing = tm(
      media({ status: 'PROCESSING', listingId: null }),
      { type: 'PROCESS_SUCCESS', ...processed, parentListingStatus: 'ACTIVE' },
      systemCtx(),
    );
    expect(noListing.effects).toEqual([]);
    expect(noListing.events[0]).toMatchObject({ payload: { mediaId: 'm1' } });
    expect(
      tm(m, { type: 'PROCESS_SUCCESS', ...processed, parentListingStatus: 'DRAFT' }, systemCtx()).effects,
    ).toEqual([]);
  });

  it('PROCESS_SUCCESS videos and rejections', () => {
    const v = media({ status: 'PROCESSING', type: 'VIDEO', mimeType: 'video/mp4' });
    const ok = (durationS?: number | null) =>
      tm(
        v,
        {
          type: 'PROCESS_SUCCESS',
          ...processed,
          detectedMagicMimeType: 'video/mp4',
          ...(durationS !== undefined ? { durationS } : {}),
        },
        systemCtx(),
      );
    expect(ok(30).state.durationS).toBe(30);
    expect(ok(null).state.durationS).toBeNull();
    expect(ok().state.durationS).toBeNull();
    expect(codeOf(() => ok(61))).toBe('VALIDATION_ERROR');

    const m = media({ status: 'PROCESSING' });
    const run = (patch: Partial<typeof processed>, ctx = systemCtx(), mm = m) =>
      tm(mm, { type: 'PROCESS_SUCCESS', ...processed, ...patch }, ctx);
    expect(codeOf(() => run({}, userCtx()))).toBe('FORBIDDEN');
    expect(codeOf(() => run({}, systemCtx(), media()))).toBe('INVALID_STATE_TRANSITION');
    expect(codeOf(() => run({ detectedMagicMimeType: 'image/svg+xml' }))).toBe('UNSUPPORTED_MEDIA_TYPE');
    expect(codeOf(() => run({ width: 0 }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => run({ height: -1 }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => run({ width: 1.5 }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => run({ height: 2.5 }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => run({ width: 9000, height: 9000 }))).toBe('VALIDATION_ERROR');
  });

  it('PROCESS_REJECT / PROCESS_FAIL', () => {
    const m = media({ status: 'PROCESSING' });
    const rej = tm(m, { type: 'PROCESS_REJECT', reason: ' nsfw ' }, systemCtx('r'));
    expect(rej.state).toMatchObject({ status: 'REJECTED', rejectionReason: 'nsfw' });
    expect(rej.effects).toEqual([{ kind: 'DELETE_R2_RAW_OBJECT', objectKeyRaw: 'raw/m1' }]);
    expect(rej.events[0]?.requestId).toBe('r');
    expect(tm(m, { type: 'PROCESS_REJECT', reason: '  ' }, systemCtx()).state.rejectionReason).toBe('INVALID_MEDIA_PAYLOAD');
    expect(codeOf(() => tm(m, { type: 'PROCESS_REJECT', reason: 'x' }, userCtx()))).toBe('FORBIDDEN');
    expect(codeOf(() => tm(media(), { type: 'PROCESS_REJECT', reason: 'x' }, systemCtx()))).toBe('INVALID_STATE_TRANSITION');

    const failed = tm(m, { type: 'PROCESS_FAIL', errorCode: ' E1 ' }, systemCtx());
    expect(failed.state).toMatchObject({ status: 'FAILED', rejectionReason: 'E1' });
    expect(tm(m, { type: 'PROCESS_FAIL', errorCode: ' ' }, systemCtx()).state.rejectionReason).toBe('PROCESSING_FAILED');
    expect(codeOf(() => tm(m, { type: 'PROCESS_FAIL', errorCode: 'x' }, userCtx()))).toBe('FORBIDDEN');
    expect(codeOf(() => tm(media(), { type: 'PROCESS_FAIL', errorCode: 'x' }, systemCtx()))).toBe('INVALID_STATE_TRANSITION');
  });

  it('RETRY_PROCESS', () => {
    const m = media({ status: 'FAILED', rejectionReason: 'E' });
    const sys = tm(m, { type: 'RETRY_PROCESS' }, systemCtx());
    expect(sys.state).toMatchObject({ status: 'PROCESSING', rejectionReason: null });
    expect(sys.effects).toEqual([
      { kind: 'ENQUEUE_MEDIA_PROCESS', mediaId: 'm1', jobId: `media:m1:retry:${NOW.getTime()}` },
    ]);
    expect(tm(m, { type: 'RETRY_PROCESS' }, userCtx()).state.status).toBe('PROCESSING');
    expect(codeOf(() => tm(m, { type: 'RETRY_PROCESS' }, userCtx({ userId: 'z' })))).toBe('FORBIDDEN');
    expect(codeOf(() => tm(m, { type: 'RETRY_PROCESS' }, { now: NOW, actorKind: 'USER' }))).toBe('FORBIDDEN');
    expect(codeOf(() => tm(media(), { type: 'RETRY_PROCESS' }, systemCtx()))).toBe('INVALID_STATE_TRANSITION');
  });
});

describe('assertCanDeleteMedia', () => {
  const m = { id: 'm1', ownerId: 'seller-1', status: 'READY' as const, type: 'IMAGE' as const, listingId: 'lst-1' };

  it('returns variant deletion effects', () => {
    expect(assertCanDeleteMedia({ media: m }, userCtx())).toEqual([
      { kind: 'DELETE_R2_ALL_VARIANTS', mediaId: 'm1', objectKeyRaw: 'media/m1' },
    ]);
    expect(assertCanDeleteMedia({ media: m, parentListingStatus: 'DRAFT' }, userCtx())).toHaveLength(1);
    expect(
      assertCanDeleteMedia({ media: m, parentListingStatus: 'ACTIVE', currentReadyImageCount: 2 }, userCtx()),
    ).toHaveLength(1);
    expect(
      assertCanDeleteMedia({ media: { ...m, status: 'FAILED' }, parentListingStatus: 'ACTIVE' }, userCtx()),
    ).toHaveLength(1);
    expect(
      assertCanDeleteMedia({ media: { ...m, type: 'VIDEO' }, parentListingStatus: 'ACTIVE' }, userCtx()),
    ).toHaveLength(1);
  });

  it('protects the last READY photo on live listings', () => {
    for (const parentListingStatus of ['ACTIVE', 'PAUSED', 'RESERVED'] as ListingStatus[]) {
      expect(codeOf(() => assertCanDeleteMedia({ media: m, parentListingStatus }, userCtx()))).toBe('INVALID_STATE_TRANSITION');
    }
    expect(
      codeOf(() =>
        assertCanDeleteMedia({ media: m, parentListingStatus: 'ACTIVE', currentReadyImageCount: 1 }, userCtx()),
      ),
    ).toBe('INVALID_STATE_TRANSITION');
  });

  it('rejects invalid callers', () => {
    expect(codeOf(() => assertCanDeleteMedia({ media: m }, { ...userCtx(), now: new Date('x') }))).toBe('VALIDATION_ERROR');
    expect(codeOf(() => assertCanDeleteMedia({ media: m }, userCtx({ userId: 'z' })))).toBe('FORBIDDEN');
    expect(codeOf(() => assertCanDeleteMedia({ media: m }, { now: NOW }))).toBe('FORBIDDEN');
  });
});

describe('evaluateMediaOrphanGc', () => {
  const gc = (
    patch: Partial<Pick<MediaSnapshot, 'status' | 'purpose' | 'listingId' | 'updatedAt'>>,
    ctx: { parentListingStatus?: ListingStatus | null; hasUnresolvedRiskSignal?: boolean } = {},
  ) =>
    evaluateMediaOrphanGc(
      { status: 'READY', purpose: 'LISTING', listingId: 'lst-1', createdAt: at(-100 * DAY), updatedAt: at(-HOUR), ...patch },
      { now: NOW, ...ctx },
    );

  it('evaluates each reason', () => {
    expect(gc({ status: 'UPLOADING', updatedAt: at(-3 * HOUR) })).toMatchObject({ eligible: true, reason: 'ABANDONED_UPLOAD_2H' });
    expect(gc({ status: 'UPLOADING', updatedAt: at(-HOUR) })).toMatchObject({ eligible: false, reason: 'ACTIVE_RETAINED' });
    expect(gc({ status: 'FAILED', updatedAt: at(-25 * HOUR) })).toMatchObject({ eligible: true, reason: 'FAILED_OR_REJECTED_24H' });
    expect(gc({ status: 'REJECTED', updatedAt: at(-25 * HOUR) }).reason).toBe('FAILED_OR_REJECTED_24H');
    expect(gc({ status: 'FAILED', updatedAt: at(-HOUR) }).eligible).toBe(false);
    expect(gc({ purpose: 'SEARCH', updatedAt: at(-25 * HOUR) })).toMatchObject({ eligible: true, reason: 'SEARCH_TEMP_24H' });
    expect(gc({ purpose: 'SEARCH', updatedAt: at(-HOUR) }).eligible).toBe(false);
    expect(gc({ listingId: null, updatedAt: at(-25 * HOUR) })).toMatchObject({ eligible: true, reason: 'UNATTACHED_ORPHAN_24H' });
    expect(gc({ listingId: null, updatedAt: at(-HOUR) }).eligible).toBe(false);
    expect(gc({ purpose: 'AVATAR' as never, listingId: null, updatedAt: at(-25 * HOUR) }).eligible).toBe(false);
    expect(gc({ updatedAt: at(-31 * DAY) }, { parentListingStatus: 'DRAFT' })).toMatchObject({
      eligible: true,
      reason: 'STALE_DRAFT_30D',
    });
    expect(gc({ updatedAt: at(-29 * DAY) }, { parentListingStatus: 'DRAFT' }).eligible).toBe(false);
    expect(gc({ updatedAt: at(-31 * DAY) }, { parentListingStatus: 'ACTIVE' }).eligible).toBe(false);
  });

  it('holds media for risk investigations and clamps negative ages', () => {
    expect(gc({ status: 'FAILED', updatedAt: at(-48 * HOUR) }, { hasUnresolvedRiskSignal: true })).toMatchObject({
      eligible: false,
      reason: 'HELD_FOR_RISK_INVESTIGATION',
    });
    expect(gc({ updatedAt: at(HOUR) }).ageMs).toBe(0);
    expect(gc({ updatedAt: at(-HOUR) }).ageMs).toBe(HOUR);
    expect(codeOf(() => evaluateMediaOrphanGc(media(), { now: new Date('x') }))).toBe('VALIDATION_ERROR');
  });
});
