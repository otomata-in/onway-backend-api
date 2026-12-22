import { Prisma, type ListingStatus } from '@prisma/client';
import { getPrismaClient } from '../client.js';
import type { DbQueryExecutor, DuplicateMediaPhashMatchRow } from './types.js';

export const PHASH_DUPES_DEFAULT_MAX_HAMMING = 8 as const;
export const PHASH_DUPES_MAX_HAMMING = 16 as const;
export const PHASH_DUPES_DEFAULT_LIMIT = 20 as const;
export const PHASH_DUPES_MAX_LIMIT = 50 as const;

export interface PhashDupesQueryInput {
  /** 64-bit perceptual hash (`BigInt`, signed or unsigned). */
  readonly phash: bigint;
  /** Optional listing ID to exclude from results (typically the source listing). */
  readonly excludeListingId?: string | undefined;
  /** When provided, excludes all media belonging to this seller (cross-seller check). */
  readonly excludeSellerId?: string | undefined;
  /** Maximum 64-bit Hamming distance (default `8`, clamped `0..16`). */
  readonly maxHammingDistance?: number | undefined;
  readonly limit?: number | undefined;
}

interface RawPhashDupeRow {
  media_id: string;
  listing_id: string;
  public_code: string;
  seller_id: string;
  status: ListingStatus;
  title: string;
  hamming_distance: number;
  cross_seller_match: boolean;
}

function splitSigned16Bands(phash: bigint): readonly [number, number, number, number] {
  const toSigned16 = (shift: bigint): number => {
    const u16 = Number((phash >> shift) & 0xffffn);
    return u16 >= 0x8000 ? u16 - 0x10000 : u16;
  };
  return [toSigned16(48n), toSigned16(32n), toSigned16(16n), toSigned16(0n)] as const;
}

/**
 * `Q10b` — Cross-Seller Perceptual Hash Duplicate Lookup (`03 §6 Q10b`).
 *
 * Uses the four B-tree indexed 16-bit signed `SMALLINT` band columns (`phash_band0..3`)
 * maintained by `trg_listing_media_phash_bands` for sub-ms candidate prefiltering,
 * followed by exact 64-bit `bit_count((m.phash # $phash)::bit(64)) <= maxHammingDistance`
 * (default `<= 8`). Excludes same-seller images when `excludeSellerId` is provided.
 * Strictly zero private `location` or PII exposure.
 */
export async function queryPhashDupes(
  input: PhashDupesQueryInput,
  db?: DbQueryExecutor,
): Promise<readonly DuplicateMediaPhashMatchRow[]> {
  const executor = db ?? getPrismaClient();
  const maxDist = Math.max(
    0,
    Math.min(Math.floor(input.maxHammingDistance ?? PHASH_DUPES_DEFAULT_MAX_HAMMING), PHASH_DUPES_MAX_HAMMING),
  );
  const limit = Math.max(
    1,
    Math.min(Math.floor(input.limit ?? PHASH_DUPES_DEFAULT_LIMIT), PHASH_DUPES_MAX_LIMIT),
  );

  const signedPhash = BigInt.asIntN(64, input.phash);
  const [band0, band1, band2, band3] = splitSigned16Bands(signedPhash);

  const excludeListingSql = input.excludeListingId
    ? Prisma.sql`AND m.listing_id <> ${input.excludeListingId}::uuid`
    : Prisma.empty;

  const excludeSellerSql = input.excludeSellerId
    ? Prisma.sql`AND l.seller_id <> ${input.excludeSellerId}::uuid`
    : Prisma.empty;

  const crossSellerExpr = input.excludeSellerId
    ? Prisma.sql`(l.seller_id <> ${input.excludeSellerId}::uuid)`
    : Prisma.sql`true`;

  const rows = await executor.$queryRaw<RawPhashDupeRow[]>(Prisma.sql`
    SELECT
      m.id AS media_id,
      m.listing_id,
      l.public_code,
      l.seller_id,
      l.status,
      l.title,
      bit_count((m.phash # ${signedPhash}::bigint)::bit(64))::int AS hamming_distance,
      ${crossSellerExpr} AS cross_seller_match
    FROM public.listing_media m
    JOIN public.listings l ON l.id = m.listing_id
    WHERE m.phash IS NOT NULL
      AND m.status = 'READY'
      AND l.deleted_at IS NULL
      AND (
        m.phash_band0 = ${band0}::smallint
        OR m.phash_band1 = ${band1}::smallint
        OR m.phash_band2 = ${band2}::smallint
        OR m.phash_band3 = ${band3}::smallint
      )
      AND bit_count((m.phash # ${signedPhash}::bigint)::bit(64)) <= ${maxDist}
      ${excludeListingSql}
      ${excludeSellerSql}
    ORDER BY hamming_distance ASC, cross_seller_match DESC, m.created_at ASC
    LIMIT ${limit}
  `);

  return rows.map((row) => ({
    mediaId: row.media_id,
    listingId: row.listing_id,
    publicCode: row.public_code,
    sellerId: row.seller_id,
    status: row.status,
    title: row.title,
    hammingDistance: row.hamming_distance,
    crossSellerMatch: row.cross_seller_match,
  }));
}
