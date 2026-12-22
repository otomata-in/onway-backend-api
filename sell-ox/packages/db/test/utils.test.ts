import { describe, expect, it } from 'vitest';
import type { IdempotencyKey, IdempotencyStatus } from '@prisma/client';
import { TECHNOPARK_CENTER } from '@sellox/config';
import { sanitizeQueryShapeForLog } from '../src/client.js';
import { splitPhashSignedBands } from '../src/index.js';
import {
  computeFuzzedLocation,
  computeFuzzPolarVector,
  computeSphericalDistanceM,
  FUZZ_MAX_RADIUS_M,
  FUZZ_MIN_RADIUS_M,
  shouldRotateFuzzEpoch,
  verifyFuzzedLocationDistance,
} from '../src/utils/fuzz.js';
import {
  assertOptimisticCasApplied,
  buildIdempotencyCompositeKey,
  canonicalizeJson,
  computeRequestPayloadHash,
  executeIdempotent,
  type CachedIdempotencyRecord,
  type IdempotencyKeyDelegateLike,
  type IdempotencyTier1Cache,
  OptimisticCasConflictError,
  withExpectedVersion,
} from '../src/utils/idempotency.js';
import {
  generateDeterministicPublicCode,
  generatePublicCode,
  isValidPublicCode,
  normalizePublicCode,
} from '../src/utils/publicCode.js';

const TEST_FUZZ_SECRET = 'sx_test_location_fuzz_secret_0123456789abcdef';

function createInMemoryIdempotencyStore(): {
  delegate: IdempotencyKeyDelegateLike;
  rows: Map<string, IdempotencyKey>;
} {
  const rows = new Map<string, IdempotencyKey>();

  const delegate: IdempotencyKeyDelegateLike = {
    async findUnique({ where }) {
      return rows.get(where.key) ?? null;
    },
    async create({ data }) {
      if (rows.has(data.key)) {
        const dupErr = Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
        throw dupErr;
      }
      const created: IdempotencyKey = {
        key: data.key,
        requestHash: data.requestHash,
        status: data.status,
        statusCode: null,
        responseJson: null,
        expiresAt: data.expiresAt,
        createdAt: new Date(),
      };
      rows.set(data.key, created);
      return created;
    },
    async updateMany({ where, data }) {
      const existing = rows.get(where.key);
      if (!existing) {
        return { count: 0 };
      }
      if (where.status !== undefined && existing.status !== where.status) {
        return { count: 0 };
      }
      if (
        where.expiresAt?.lte !== undefined &&
        existing.expiresAt.getTime() > where.expiresAt.lte.getTime()
      ) {
        return { count: 0 };
      }
      const updated: IdempotencyKey = {
        ...existing,
        requestHash: data.requestHash ?? existing.requestHash,
        status: (data.status ?? existing.status) as IdempotencyStatus,
        statusCode: data.statusCode !== undefined ? data.statusCode : existing.statusCode,
        responseJson:
          data.responseJson !== undefined
            ? (data.responseJson as IdempotencyKey['responseJson'])
            : existing.responseJson,
        expiresAt: data.expiresAt ?? existing.expiresAt,
      };
      rows.set(where.key, updated);
      return { count: 1 };
    },
    async deleteMany({ where }) {
      const existing = rows.get(where.key);
      if (!existing) {
        return { count: 0 };
      }
      if (where.status !== undefined && existing.status !== where.status) {
        return { count: 0 };
      }
      rows.delete(where.key);
      return { count: 1 };
    },
  };

  return { delegate, rows };
}

describe('@sellox/db — Deterministic Location Fuzzing (00 D-26, 03 §8.1, 10 §19)', () => {
  it('projects 1,000 listings strictly inside the [250, 600) m annulus around Technopark', () => {
    for (let i = 0; i < 1000; i += 1) {
      const listingId = `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
      const result = computeFuzzedLocation(
        TECHNOPARK_CENTER.LAT,
        TECHNOPARK_CENTER.LNG,
        listingId,
        TEST_FUZZ_SECRET,
      );

      expect(result.radiusM).toBeGreaterThanOrEqual(FUZZ_MIN_RADIUS_M);
      expect(result.radiusM).toBeLessThan(FUZZ_MAX_RADIUS_M);
      expect(result.azimuthRad).toBeGreaterThanOrEqual(0);
      expect(result.azimuthRad).toBeLessThan(2 * Math.PI);

      const check = verifyFuzzedLocationDistance(
        TECHNOPARK_CENTER.LAT,
        TECHNOPARK_CENTER.LNG,
        result.publicLat,
        result.publicLng,
      );
      expect(check.valid).toBe(true);
      expect(check.distanceM).toBeGreaterThanOrEqual(250 - 1e-6);
      expect(check.distanceM).toBeLessThan(600 + 1e-6);
      expect(Math.abs(check.distanceM - result.radiusM)).toBeLessThan(1e-4);
    }
  });

  it('is 100% deterministic for identical (listingId, secret, fuzzEpoch) and rotates on fuzzEpoch increment', () => {
    const listingId = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
    const first = computeFuzzedLocation(8.5681, 76.8731, listingId, TEST_FUZZ_SECRET, 0);
    const second = computeFuzzedLocation(8.5681, 76.8731, listingId, TEST_FUZZ_SECRET, 0);
    expect(second).toEqual(first);

    const rotated = computeFuzzedLocation(8.5681, 76.8731, listingId, TEST_FUZZ_SECRET, 1);
    expect(rotated.publicLat).not.toBe(first.publicLat);
    expect(rotated.publicLng).not.toBe(first.publicLng);
    expect(
      verifyFuzzedLocationDistance(8.5681, 76.8731, rotated.publicLat, rotated.publicLng).valid,
    ).toBe(true);
  });

  it('enforces >= 32-char LOCATION_FUZZ_SECRET and detects > 100 m pin moves for epoch rotation', () => {
    expect(() => computeFuzzPolarVector('listing-1', 'too_short_secret')).toThrow(
      /at least 32 characters/,
    );
    expect(() => computeFuzzPolarVector('listing-1', TEST_FUZZ_SECRET, -1)).toThrow(
      /non-negative integer/,
    );

    // ~22 m move -> keep epoch
    expect(shouldRotateFuzzEpoch(8.5581, 76.8816, 8.5583, 76.8816)).toBe(false);
    // ~220 m move -> rotate epoch
    expect(shouldRotateFuzzEpoch(8.5581, 76.8816, 8.5601, 76.8816)).toBe(true);
    // Exact distance sanity check between Kazhakkoottam (8.5681, 76.8731) & Technopark (8.5581, 76.8816) ~ 1,452 m
    const distM = computeSphericalDistanceM(8.5681, 76.8731, 8.5581, 76.8816);
    expect(distM).toBeGreaterThan(1440);
    expect(distM).toBeLessThan(1470);
  });
});

describe('@sellox/db — Crockford Base32 Public Codes (00 D-25)', () => {
  it('generates valid SX-XXXXXX codes excluding I, L, O, U', () => {
    for (let i = 0; i < 500; i += 1) {
      const code = generatePublicCode();
      expect(isValidPublicCode(code)).toBe(true);
      expect(code.slice(3)).not.toMatch(/[ILOU]/);
    }

    const detA = generateDeterministicPublicCode('listing:kzk-plot-01');
    const detB = generateDeterministicPublicCode('listing:kzk-plot-01');
    expect(detA).toBe(detB);
    expect(isValidPublicCode(detA)).toBe(true);
  });

  it('rejects excluded characters cleanly and normalizes human typo lookalikes', () => {
    expect(isValidPublicCode('SX-7K3P9Q')).toBe(true);
    expect(isValidPublicCode('SX-7K3PIQ')).toBe(false);
    expect(isValidPublicCode('SX-7K3PLQ')).toBe(false);
    expect(isValidPublicCode('SX-7K3POQ')).toBe(false);
    expect(isValidPublicCode('SX-7K3PUQ')).toBe(false);
    expect(isValidPublicCode('sx-7k3p9q')).toBe(false);

    expect(normalizePublicCode(' sx7k3poq ')).toBe('SX-7K3P0Q');
    expect(normalizePublicCode('sx-il0abc')).toBe('SX-110ABC');
    expect(normalizePublicCode('SX-7K3PUQ')).toBeNull();
  });
});

describe('@sellox/db — Two-Tier SHA-256 Idempotency & Optimistic CAS (00 §8, 03 §7.3)', () => {
  it('computes identical SHA-256 payload digests regardless of object property insertion order', () => {
    const hashA = computeRequestPayloadHash({
      title: 'Plot in Kazhakkoottam',
      priceInr: 4500000,
      attributes: { area_unit: 'cents', area_value: 5 },
      optionalField: undefined,
    });
    const hashB = computeRequestPayloadHash({
      attributes: { area_value: 5, area_unit: 'cents' },
      priceInr: 4500000,
      title: 'Plot in Kazhakkoottam',
    });
    expect(hashA).toBe(hashB);
    expect(canonicalizeJson({ b: 2, a: 1 })).toBe('{"a":1,"b":2}');
  });

  it('executes handler once, replays cached response on duplicate key, and flags PAYLOAD_MISMATCH', async () => {
    const { delegate } = createInMemoryIdempotencyStore();
    const tier1Map = new Map<string, CachedIdempotencyRecord>();
    const tier1Cache: IdempotencyTier1Cache = {
      async get(k) {
        return tier1Map.get(k) ?? null;
      },
      async set(k, rec) {
        tier1Map.set(k, rec);
      },
      async delete(k) {
        tier1Map.delete(k);
      },
    };

    const scope = {
      actorScope: 'user-123',
      method: 'POST',
      route: '/v1/listings',
      idempotencyKey: 'idem_01JFK7Z8M2',
    };
    expect(buildIdempotencyCompositeKey(scope)).toBe('user-123:POST:/v1/listings:idem_01JFK7Z8M2');

    let invocations = 0;
    const first = await executeIdempotent({
      scope,
      payload: { categoryKey: 'motors.bike', priceInr: 125000 },
      tier1Cache,
      db: { idempotencyKey: delegate },
      handler: async () => {
        invocations += 1;
        return { statusCode: 201, response: { id: 'lst-1', priceInr: 125000 } };
      },
    });
    expect(first).toEqual({
      outcome: 'EXECUTED',
      statusCode: 201,
      response: { id: 'lst-1', priceInr: 125000 },
    });
    expect(invocations).toBe(1);

    // Exact retry hits Tier-1 / Tier-2 replay without re-invoking handler
    const replay = await executeIdempotent({
      scope,
      payload: { priceInr: 125000, categoryKey: 'motors.bike' },
      tier1Cache,
      db: { idempotencyKey: delegate },
      handler: async () => {
        invocations += 1;
        return { statusCode: 201, response: { id: 'lst-2', priceInr: 125000 } };
      },
    });
    expect(replay).toEqual({
      outcome: 'REPLAYED',
      statusCode: 201,
      response: { id: 'lst-1', priceInr: 125000 },
    });
    expect(invocations).toBe(1);

    // Reusing key with mutated payload returns PAYLOAD_MISMATCH (409 CONFLICT)
    const mismatch = await executeIdempotent({
      scope,
      payload: { categoryKey: 'motors.bike', priceInr: 99000 },
      tier1Cache,
      db: { idempotencyKey: delegate },
      handler: async () => ({ statusCode: 201, response: { id: 'lst-3', priceInr: 99000 } }),
    });
    expect(mismatch).toEqual({ outcome: 'PAYLOAD_MISMATCH' });
  });

  it('enforces optimistic version CAS helpers and redacts inline SQL literals in slow-query logs', () => {
    expect(withExpectedVersion({ id: 'offer-1' }, 3)).toEqual({ id: 'offer-1', version: 3 });
    expect(() =>
      assertOptimisticCasApplied(
        { count: 0 },
        { entity: 'Offer', entityId: 'offer-1', expectedVersion: 3 },
      ),
    ).toThrow(OptimisticCasConflictError);

    const scrubbed = sanitizeQueryShapeForLog(
      "SELECT id FROM users WHERE phone_e164 = '+919876543210' AND email = 'secret@example.com'",
    );
    expect(scrubbed).not.toContain('+919876543210');
    expect(scrubbed).not.toContain('secret@example.com');
    expect(scrubbed).toBe("SELECT id FROM users WHERE phone_e164 = '?' AND email = '?'");
  });
});

describe('@sellox/db — 64-bit pHash Signed SMALLINT Band Splitting', () => {
  it('splits positive and negative 64-bit BigInt pHashes into 4 signed 16-bit bands (-32768..32767)', () => {
    expect(splitPhashSignedBands(0n)).toEqual([0, 0, 0, 0]);
    expect(splitPhashSignedBands(-1n)).toEqual([-1, -1, -1, -1]);
    // 0x7fff_8000_0001_ffff -> [32767, -32768, 1, -1]
    const sample = (0x7fffn << 48n) | (0x8000n << 32n) | (0x0001n << 16n) | 0xffffn;
    expect(splitPhashSignedBands(sample)).toEqual([32767, -32768, 1, -1]);
  });
});
