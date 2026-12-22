import {
  Prisma,
  type ListingStatus,
  type ReportTargetType,
  type RiskLevel,
} from '@prisma/client';
import { getPrismaClient } from '../client.js';
import type {
  DbQueryExecutor,
  DuplicateMediaPhashMatchRow,
  ModerationQueueItemRow,
} from './types.js';

export const MODERATION_QUEUE_DEFAULT_LIMIT = 30 as const;
export const MODERATION_QUEUE_MAX_LIMIT = 100 as const;
export const PHASH_DEFAULT_MAX_HAMMING_DISTANCE = 6 as const;

export type ModerationQueueKind = 'ALL' | 'REPORTED' | 'PENDING_REVIEW' | 'HIGH_RISK';

export interface ModerationQueueQueryInput {
  readonly kind?: ModerationQueueKind | undefined;
  readonly modeKey?: string | undefined;
  readonly targetType?: ReportTargetType | undefined;
  readonly limit?: number | undefined;
}

interface RawModerationQueueRow {
  target_type: ReportTargetType;
  target_id: string;
  report_count: number;
  max_risk_score: number;
  top_risk_level: RiskLevel;
  report_reasons: string[] | null;
  signal_types: string[] | null;
  queued_since: Date;
  priority_score: number;
  listing_id: string | null;
  listing_public_code: string | null;
  listing_title: string | null;
  listing_status: ListingStatus | null;
  listing_mode_key: string | null;
  listing_category_key: string | null;
  listing_price_inr: number | null;
  listing_seller_id: string | null;
  listing_seller_name: string | null;
}

/**
 * Converts any 64-bit BigInt perceptual hash (whether signed or unsigned `0..2^64-1`)
 * into two's-complement signed 64-bit `BigInt` (`-2^63..2^63-1`) matching PostgreSQL `BIGINT`.
 */
export function toSignedInt64Phash(phash: bigint): bigint {
  return BigInt.asIntN(64, phash);
}

/**
 * Splits a 64-bit `phash` into 4×16-bit signed `SMALLINT` (`-32768..32767`) values
 * matching `public.sellox_u16_to_i16` in migration `0002`.
 */
function splitSignedPhashBands(phash: bigint): readonly [number, number, number, number] {
  const toSigned16 = (shift: bigint): number => {
    const u16 = Number((phash >> shift) & 0xffffn);
    return u16 >= 0x8000 ? u16 - 0x10000 : u16;
  };
  return [toSigned16(48n), toSigned16(32n), toSigned16(16n), toSigned16(0n)] as const;
}

/**
 * `Q10a` — Priority-Ranked Moderation Queue (`GET /v1/admin/moderation/queue`, `03 §6 Q10a`).
 *
 * Ranks targets across open/in-review `reports`, unresolved `risk_signals`, and
 * `PENDING_REVIEW` listings by composite priority:
 *   `max_risk_score * 2 + report_count * 25 + LEAST(age_hours * 3, 120) + pending_review_bonus`
 * without ever exposing private `listings.location`.
 */
export async function queryModerationQueue(
  input: ModerationQueueQueryInput = {},
  db?: DbQueryExecutor,
): Promise<readonly ModerationQueueItemRow[]> {
  const executor = db ?? getPrismaClient();
  const limit = Math.max(
    1,
    Math.min(input.limit ?? MODERATION_QUEUE_DEFAULT_LIMIT, MODERATION_QUEUE_MAX_LIMIT),
  );
  const kind: ModerationQueueKind = input.kind ?? 'ALL';

  const targetTypeSql = input.targetType
    ? Prisma.sql`AND c.target_type = ${input.targetType}::"ReportTargetType"`
    : Prisma.empty;

  const modeSql =
    input.modeKey && input.modeKey !== 'all'
      ? Prisma.sql`AND l.mode_key = ${input.modeKey}`
      : Prisma.empty;

  const kindSql =
    kind === 'REPORTED'
      ? Prisma.sql`AND c.report_count > 0`
      : kind === 'PENDING_REVIEW'
        ? Prisma.sql`AND l.status = 'PENDING_REVIEW'::"ListingStatus"`
        : kind === 'HIGH_RISK'
          ? Prisma.sql`AND (c.top_risk_level = 'HIGH'::"RiskLevel" OR c.max_risk_score >= 70)`
          : Prisma.empty;

  const rows = await executor.$queryRaw<RawModerationQueueRow[]>(Prisma.sql`
    WITH open_reports AS (
      SELECT
        r.target_type,
        r.target_id,
        COUNT(*)::int AS report_count,
        MIN(r.created_at) AS oldest_report_at,
        ARRAY_AGG(DISTINCT r.reason::text) AS reasons
      FROM public.reports r
      WHERE r.status IN ('OPEN', 'IN_REVIEW')
      GROUP BY r.target_type, r.target_id
    ),
    open_risks AS (
      SELECT
        rs.target_type,
        rs.target_id,
        MAX(rs.score)::int AS max_risk_score,
        CASE MAX(CASE rs.risk_level WHEN 'HIGH' THEN 3 WHEN 'MEDIUM' THEN 2 ELSE 1 END)
          WHEN 3 THEN 'HIGH'::"RiskLevel"
          WHEN 2 THEN 'MEDIUM'::"RiskLevel"
          ELSE 'LOW'::"RiskLevel"
        END AS top_risk_level,
        MIN(rs.created_at) AS oldest_risk_at,
        ARRAY_AGG(DISTINCT rs.signal_type::text) AS signal_types
      FROM public.risk_signals rs
      WHERE rs.resolved_at IS NULL
      GROUP BY rs.target_type, rs.target_id
    ),
    pending_listings AS (
      SELECT
        'LISTING'::"ReportTargetType" AS target_type,
        pl.id AS target_id,
        pl.created_at AS queued_at
      FROM public.listings pl
      WHERE pl.status = 'PENDING_REVIEW' AND pl.deleted_at IS NULL
    ),
    all_targets AS (
      SELECT target_type, target_id FROM open_reports
      UNION
      SELECT target_type, target_id FROM open_risks
      UNION
      SELECT target_type, target_id FROM pending_listings
    ),
    combined AS (
      SELECT
        at.target_type,
        at.target_id,
        COALESCE(rep.report_count, 0)::int AS report_count,
        COALESCE(rsk.max_risk_score, 0)::int AS max_risk_score,
        COALESCE(rsk.top_risk_level, 'LOW'::"RiskLevel") AS top_risk_level,
        COALESCE(rep.reasons, ARRAY[]::text[]) AS report_reasons,
        COALESCE(rsk.signal_types, ARRAY[]::text[]) AS signal_types,
        COALESCE(
          LEAST(rep.oldest_report_at, rsk.oldest_risk_at),
          rep.oldest_report_at,
          rsk.oldest_risk_at,
          pl.queued_at,
          NOW()
        ) AS queued_since
      FROM all_targets at
      LEFT JOIN open_reports rep
        ON rep.target_type = at.target_type AND rep.target_id = at.target_id
      LEFT JOIN open_risks rsk
        ON rsk.target_type = at.target_type AND rsk.target_id = at.target_id
      LEFT JOIN pending_listings pl
        ON pl.target_type = at.target_type AND pl.target_id = at.target_id
    )
    SELECT
      c.target_type,
      c.target_id,
      c.report_count,
      c.max_risk_score,
      c.top_risk_level,
      c.report_reasons,
      c.signal_types,
      c.queued_since,
      ROUND(
        (
          c.max_risk_score * 2.0
          + c.report_count * 25.0
          + LEAST(
              GREATEST(EXTRACT(EPOCH FROM (NOW() - c.queued_since)) / 3600.0, 0.0) * 3.0,
              120.0
            )
          + CASE WHEN l.status = 'PENDING_REVIEW' THEN 15.0 ELSE 0.0 END
        )::numeric,
        2
      )::double precision AS priority_score,
      l.id AS listing_id,
      l.public_code AS listing_public_code,
      l.title AS listing_title,
      l.status AS listing_status,
      l.mode_key AS listing_mode_key,
      l.category_key AS listing_category_key,
      l.price_inr AS listing_price_inr,
      l.seller_id AS listing_seller_id,
      su.display_name AS listing_seller_name
    FROM combined c
    LEFT JOIN public.listings l
      ON c.target_type = 'LISTING' AND l.id = c.target_id
    LEFT JOIN public.users su
      ON su.id = l.seller_id
    WHERE true
      ${targetTypeSql}
      ${modeSql}
      ${kindSql}
    ORDER BY priority_score DESC, c.queued_since ASC, c.target_id ASC
    LIMIT ${limit}
  `);

  return rows.map((row) => ({
    targetType: row.target_type,
    targetId: row.target_id,
    reportCount: row.report_count,
    maxRiskScore: row.max_risk_score,
    topRiskLevel: row.top_risk_level,
    reportReasons: row.report_reasons ?? [],
    signalTypes: row.signal_types ?? [],
    queuedSince: row.queued_since,
    priorityScore: row.priority_score,
    listing:
      row.listing_id &&
      row.listing_public_code &&
      row.listing_title &&
      row.listing_status &&
      row.listing_mode_key &&
      row.listing_category_key &&
      row.listing_price_inr !== null &&
      row.listing_seller_id &&
      row.listing_seller_name
        ? {
            id: row.listing_id,
            publicCode: row.listing_public_code,
            title: row.listing_title,
            status: row.listing_status,
            modeKey: row.listing_mode_key,
            categoryKey: row.listing_category_key,
            priceInr: row.listing_price_inr,
            sellerId: row.listing_seller_id,
            sellerDisplayName: row.listing_seller_name,
          }
        : null,
  }));
}

export interface DuplicatePhashQueryInput {
  readonly sourceListingId: string;
  readonly sellerId: string;
  readonly phash: bigint;
  readonly maxHammingDistance?: number | undefined;
  readonly crossSellerOnly?: boolean | undefined;
  readonly limit?: number | undefined;
}

/**
 * `Q10b` — 64-Bit `phash_band0..3` Pre-Filtered `bit_count` Hamming Distance Duplicate-Photo Finder (`03 §6 Q10b`).
 *
 * Uses the four signed `SMALLINT` 16-bit bands (`phash_band0..3`) maintained by
 * `trg_listing_media_phash_bands` (`0002`) for B-tree pre-filtering followed by exact
 * 64-bit `bit_count((m.phash # $phash)::bit(64)) <= maxHammingDistance` (default `<= 6`).
 */
export async function findDuplicateMediaByPhash(
  params: DuplicatePhashQueryInput,
  db?: DbQueryExecutor,
): Promise<readonly DuplicateMediaPhashMatchRow[]> {
  const executor = db ?? getPrismaClient();
  const maxDist = Math.max(
    0,
    Math.min(params.maxHammingDistance ?? PHASH_DEFAULT_MAX_HAMMING_DISTANCE, 16),
  );
  const limit = Math.max(1, Math.min(params.limit ?? 20, 50));
  const signedPhash = toSignedInt64Phash(params.phash);
  const [band0, band1, band2, band3] = splitSignedPhashBands(signedPhash);

  const crossSellerSql = params.crossSellerOnly
    ? Prisma.sql`AND l.seller_id <> ${params.sellerId}::uuid`
    : Prisma.empty;

  const rows = await executor.$queryRaw<
    Array<{
      media_id: string;
      listing_id: string;
      public_code: string;
      seller_id: string;
      status: ListingStatus;
      title: string;
      hamming_distance: number;
      cross_seller_match: boolean;
    }>
  >(Prisma.sql`
    SELECT
      m.id AS media_id,
      m.listing_id,
      l.public_code,
      l.seller_id,
      l.status,
      l.title,
      bit_count((m.phash # ${signedPhash}::bigint)::bit(64))::int AS hamming_distance,
      (l.seller_id <> ${params.sellerId}::uuid) AS cross_seller_match
    FROM public.listing_media m
    JOIN public.listings l ON l.id = m.listing_id
    WHERE m.listing_id <> ${params.sourceListingId}::uuid
      AND m.phash IS NOT NULL
      AND m.status = 'READY'
      AND l.deleted_at IS NULL
      AND (
        m.phash_band0 = ${band0}::smallint
        OR m.phash_band1 = ${band1}::smallint
        OR m.phash_band2 = ${band2}::smallint
        OR m.phash_band3 = ${band3}::smallint
      )
      AND bit_count((m.phash # ${signedPhash}::bigint)::bit(64)) <= ${maxDist}
      ${crossSellerSql}
    ORDER BY hamming_distance ASC, cross_seller_match DESC, m.created_at ASC
    LIMIT ${limit}
  `);

  return rows.map((r) => ({
    mediaId: r.media_id,
    listingId: r.listing_id,
    publicCode: r.public_code,
    sellerId: r.seller_id,
    status: r.status,
    title: r.title,
    hammingDistance: r.hamming_distance,
    crossSellerMatch: r.cross_seller_match,
  }));
}
