/**
 * @sellox/db — Public Package Entrypoint
 *
 * Re-exports:
 * - Singleton Prisma client (`prisma`, `getPrismaClient`, `createPrismaClient`, `disconnectDb`)
 * - All generated Prisma 6 types & enums (`@prisma/client`, plus `UserDevice`/`ListingBoost` aliases)
 * - Deterministic location fuzzing (`computeFuzzedLocation`, `computeSafePublicLocationSql`, etc.)
 * - Crockford Base32 `SX-XXXXXX` public codes (`generatePublicCode`, `isValidPublicCode`, etc.)
 * - Two-tier SHA-256 idempotency & optimistic CAS helpers (`executeIdempotent`, `computeRequestPayloadHash`, etc.)
 */

export * from './client.js';
export * from '@prisma/client';
export type {
  Device as UserDevice,
  Boost as ListingBoost,
  PublicApiKeyTier as PublicApiTier,
} from '@prisma/client';
export * from './utils/fuzz.js';
export * from './utils/publicCode.js';
export * from './utils/idempotency.js';
export * from './queries/index.js';

/**
 * Splits a 64-bit perceptual hash (`BigInt`) into four 16-bit signed integers
 * (`-32768..32767`) matching PostgreSQL's `trg_listing_media_phash_bands`
 * `SMALLINT` band columns (`phash_band0..3`).
 */
export function splitPhashSignedBands(phash: bigint): readonly [number, number, number, number] {
  const toSigned16 = (shift: bigint): number => {
    const u16 = Number((phash >> shift) & 0xffffn);
    return u16 >= 0x8000 ? u16 - 0x10000 : u16;
  };
  return [toSigned16(48n), toSigned16(32n), toSigned16(16n), toSigned16(0n)] as const;
}
