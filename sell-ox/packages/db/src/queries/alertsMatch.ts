import {
  Prisma,
  type AlertFrequency,
  type Language,
} from '@prisma/client';
import { getPrismaClient } from '../client.js';
import type {
  DbQueryExecutor,
  SavedSearchAlertMatchRow,
} from './types.js';

export interface MatchSavedSearchesInput {
  readonly listingId: string;
  readonly frequency?: 'INSTANT' | 'DAILY' | 'WEEKLY' | undefined;
  readonly matchReason?: 'NEW_MATCH' | 'PRICE_DROP' | undefined;
  readonly skipExistingMatches?: boolean | undefined;
}

interface RawSavedSearchMatchRow {
  saved_search_id: string;
  user_id: string;
  saved_search_name: string;
  alert_frequency: AlertFrequency;
  language: Language;
  in_quiet_hours: boolean;
  push_enabled: boolean;
  price_drop_enabled: boolean;
}

/**
 * `Q8` — Saved Search Instant & Digest Matcher (`alerts.match`, `03 §6 Q8`, `01 US-10.02`).
 *
 * Matches a newly `ACTIVE` or price-dropped listing against active `saved_searches` using:
 * - `mode_key`, `category_id` / `filters_json.categoryKey`, `listingType`, `priceMin` / `priceMax`, `condition`
 * - JSONB attribute filters (`attrsExact` containment, `attrEnums` multi-option arrays, `attrRanges` min/max bounds)
 * - Optional `query_text` FTS + substring match
 * - Spatial radius (`ST_DWithin(l.public_location, ss.center, ss.radius_m)`) OR polygon (`ST_Covers(ss.polygon::geometry, l.public_location::geometry)`)
 *   strictly evaluated against `l.public_location` (NEVER private `l.location`!)
 * - Excludes the listing's own `seller_id`, suspended/deleted users, bidirectional `blocks`, and already-matched pairs.
 */
export async function matchSavedSearchesForListing(
  params: MatchSavedSearchesInput,
  db?: DbQueryExecutor,
): Promise<readonly SavedSearchAlertMatchRow[]> {
  const executor = db ?? getPrismaClient();
  const skipExisting = params.skipExistingMatches ?? true;

  const freqSql = params.frequency
    ? Prisma.sql`AND ss.alert_frequency = ${params.frequency}::"AlertFrequency"`
    : Prisma.sql`AND ss.alert_frequency <> 'OFF'::"AlertFrequency"`;

  const dedupSql = skipExisting
    ? Prisma.sql`AND NOT EXISTS (
        SELECT 1
        FROM public.saved_search_matches m
        WHERE m.saved_search_id = ss.id AND m.listing_id = l.id
      )`
    : Prisma.empty;

  const rows = await executor.$queryRaw<RawSavedSearchMatchRow[]>(Prisma.sql`
    WITH l AS (
      SELECT
        id,
        seller_id,
        mode_key,
        category_id,
        category_key,
        listing_type,
        price_inr,
        condition,
        title,
        description,
        attributes,
        search_tsv,
        public_location
      FROM public.listings
      WHERE id = ${params.listingId}::uuid
        AND status = 'ACTIVE'
        AND deleted_at IS NULL
    ),
    ist_clock AS (
      SELECT EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata'))::int AS ist_hour
    )
    SELECT
      ss.id AS saved_search_id,
      ss.user_id,
      ss.name AS saved_search_name,
      ss.alert_frequency,
      u.language,
      CASE
        WHEN (u.quiet_hours ->> 'enabled') = 'true'
          AND (u.quiet_hours ->> 'startHour') ~ '^[0-9]+$'
          AND (u.quiet_hours ->> 'endHour') ~ '^[0-9]+$'
        THEN
          CASE
            WHEN (u.quiet_hours ->> 'startHour')::int > (u.quiet_hours ->> 'endHour')::int
              THEN (
                ic.ist_hour >= (u.quiet_hours ->> 'startHour')::int
                OR ic.ist_hour < (u.quiet_hours ->> 'endHour')::int
              )
            ELSE (
              ic.ist_hour >= (u.quiet_hours ->> 'startHour')::int
              AND ic.ist_hour < (u.quiet_hours ->> 'endHour')::int
            )
          END
        ELSE false
      END AS in_quiet_hours,
      COALESCE((u.alert_prefs ->> 'pushEnabled') <> 'false', true) AS push_enabled,
      COALESCE((u.alert_prefs ->> 'priceDropEnabled') <> 'false', true) AS price_drop_enabled
    FROM public.saved_searches ss
    CROSS JOIN l
    CROSS JOIN ist_clock ic
    JOIN public.users u ON u.id = ss.user_id
    WHERE ss.deleted_at IS NULL
      AND ss.is_paused = false
      ${freqSql}
      AND ss.user_id <> l.seller_id
      AND u.status = 'ACTIVE'
      AND u.deleted_at IS NULL
      AND (ss.mode_key = 'all' OR ss.mode_key = l.mode_key)
      AND (ss.category_id IS NULL OR ss.category_id = l.category_id)
      AND (
        ss.filters_json ->> 'categoryKey' IS NULL
        OR ss.filters_json ->> 'categoryKey' = l.category_key
      )
      AND (
        ss.filters_json ->> 'priceMin' IS NULL
        OR (
          (ss.filters_json ->> 'priceMin') ~ '^[0-9]+$'
          AND l.price_inr >= (ss.filters_json ->> 'priceMin')::int
        )
      )
      AND (
        ss.filters_json ->> 'priceMax' IS NULL
        OR (
          (ss.filters_json ->> 'priceMax') ~ '^[0-9]+$'
          AND l.price_inr <= (ss.filters_json ->> 'priceMax')::int
        )
      )
      AND (
        ss.filters_json ->> 'listingType' IS NULL
        OR l.listing_type::text = (ss.filters_json ->> 'listingType')
      )
      AND (
        ss.filters_json -> 'conditions' IS NULL
        OR jsonb_typeof(ss.filters_json -> 'conditions') <> 'array'
        OR (
          l.condition IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM jsonb_array_elements_text(ss.filters_json -> 'conditions') AS cond_val
            WHERE cond_val = l.condition::text
          )
        )
      )
      AND (
        ss.filters_json -> 'attrsExact' IS NULL
        OR jsonb_typeof(ss.filters_json -> 'attrsExact') <> 'object'
        OR l.attributes @> (ss.filters_json -> 'attrsExact')
      )
      AND (
        ss.filters_json -> 'attrEnums' IS NULL
        OR jsonb_typeof(ss.filters_json -> 'attrEnums') <> 'object'
        OR NOT EXISTS (
          SELECT 1
          FROM jsonb_each(ss.filters_json -> 'attrEnums') AS ae(attr_key, allowed_arr)
          WHERE jsonb_typeof(ae.allowed_arr) = 'array'
            AND jsonb_array_length(ae.allowed_arr) > 0
            AND NOT EXISTS (
              SELECT 1
              FROM jsonb_array_elements_text(ae.allowed_arr) AS allowed_val
              WHERE (l.attributes ->> ae.attr_key) = allowed_val
            )
        )
      )
      AND (
        ss.filters_json -> 'attrRanges' IS NULL
        OR jsonb_typeof(ss.filters_json -> 'attrRanges') <> 'object'
        OR NOT EXISTS (
          SELECT 1
          FROM jsonb_each(ss.filters_json -> 'attrRanges') AS ar(attr_key, bounds)
          WHERE jsonb_typeof(ar.bounds) = 'object'
            AND (
              (
                ar.bounds ->> 'min' IS NOT NULL
                AND (ar.bounds ->> 'min') ~ '^-?[0-9]+(\\.[0-9]+)?$'
                AND (
                  (l.attributes ->> ar.attr_key) IS NULL
                  OR (l.attributes ->> ar.attr_key) !~ '^-?[0-9]+(\\.[0-9]+)?$'
                  OR (l.attributes ->> ar.attr_key)::double precision < (ar.bounds ->> 'min')::double precision
                )
              )
              OR (
                ar.bounds ->> 'max' IS NOT NULL
                AND (ar.bounds ->> 'max') ~ '^-?[0-9]+(\\.[0-9]+)?$'
                AND (
                  (l.attributes ->> ar.attr_key) IS NULL
                  OR (l.attributes ->> ar.attr_key) !~ '^-?[0-9]+(\\.[0-9]+)?$'
                  OR (l.attributes ->> ar.attr_key)::double precision > (ar.bounds ->> 'max')::double precision
                )
              )
            )
        )
      )
      AND (
        ss.query_text IS NULL
        OR BTRIM(ss.query_text) = ''
        OR (
          l.search_tsv IS NOT NULL
          AND l.search_tsv @@ (
            websearch_to_tsquery('english', public.sellox_unaccent(ss.query_text))
            || websearch_to_tsquery('simple', public.sellox_unaccent(ss.query_text))
          )
        )
        OR LOWER(public.sellox_unaccent(l.title)) ILIKE ('%' || LOWER(public.sellox_unaccent(BTRIM(ss.query_text))) || '%')
        OR l.title ILIKE ('%' || BTRIM(ss.query_text) || '%')
      )
      AND (
        (ss.center IS NULL AND ss.polygon IS NULL)
        OR (
          ss.center IS NOT NULL
          AND ST_DWithin(
            l.public_location,
            ss.center,
            COALESCE(ss.radius_m, 5000)::double precision
          )
        )
        OR (
          ss.polygon IS NOT NULL
          AND ST_Covers(ss.polygon::geometry, l.public_location::geometry)
        )
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.blocks b
        WHERE (b.blocker_id = ss.user_id AND b.blocked_id = l.seller_id)
           OR (b.blocker_id = l.seller_id AND b.blocked_id = ss.user_id)
      )
      ${dedupSql}
    ORDER BY ss.created_at ASC
  `);

  return rows.map((r) => ({
    savedSearchId: r.saved_search_id,
    userId: r.user_id,
    savedSearchName: r.saved_search_name,
    alertFrequency: r.alert_frequency,
    language: r.language,
    inQuietHours: r.in_quiet_hours,
    pushEnabled: r.push_enabled,
    priceDropEnabled: r.price_drop_enabled,
  }));
}

export const findSavedSearchMatchesForListing = matchSavedSearchesForListing;
