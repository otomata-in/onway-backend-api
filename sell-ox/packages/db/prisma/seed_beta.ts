/**
 * Sell-Ox Phase 1 Beta supply seed runner (`P1-DB-02`, `01 §3`, `01 §13.2`).
 *
 * Strictly additive & idempotent:
 * - Inserts 240 additional bilingual (`~75% en`, `~25% ml`) Thiruvananthapuram `ACTIVE`
 *   listings using deterministic UUIDv5 keys, `computeFuzzedLocation`, parameterized
 *   `$executeRaw` (`ST_GeogFromText`), and `ON CONFLICT DO NOTHING`.
 * - Does NOT modify existing `seed.ts` users, localities, categories, or listings.
 * - Running it repeatedly produces identical row counts with zero duplicates.
 */
import { PrismaClient } from '@prisma/client';
import { computeFuzzedLocation } from '../src/utils/fuzz.js';
import { type SeedListingDef } from './seed_data/listings.js';
import { BETA_SEED_LISTINGS, buildEmbedding } from './seed_data/listings_beta.js';

const DEV_FALLBACK_FUZZ_SECRET = 'sellox-dev-only-location-fuzz-secret-0123456789';
const DAY_MS = 86_400_000;

function pointWkt(lat: number, lng: number): string {
  return `SRID=4326;POINT(${String(lng)} ${String(lat)})`;
}

function vectorLiteral(values: readonly number[]): string {
  return `[${values.join(',')}]`;
}

async function seedBetaListing(
  db: PrismaClient,
  l: SeedListingDef,
  secret: string,
  now: number,
): Promise<void> {
  const exact = l.locationPrecision === 'EXACT';
  const pub = exact
    ? { publicLat: l.lat, publicLng: l.lng }
    : computeFuzzedLocation(l.lat, l.lng, l.id, secret, l.fuzzEpoch);

  const publishedAt = new Date(now - l.publishedDaysAgo * DAY_MS);
  const expiresAt = new Date(publishedAt.getTime() + l.validityDays * DAY_MS);
  const attrs = JSON.stringify(l.attributes);

  await db.$executeRaw`
    INSERT INTO listings (id, public_code, seller_id, mode_key, category_id, category_key, locality_id, locality_name,
      district, listing_type, status, title, description, language, price_inr, negotiable, open_to_exchange, condition,
      attributes, location, public_location, location_precision, public_lat, public_lng, fuzz_epoch, boundary,
      price_verdict, risk_score, risk_level, views_count, saves_count, published_at, expires_at, sold_at, reserved_until)
    VALUES (${l.id}::uuid, ${l.publicCode}, ${l.sellerId}::uuid, ${l.modeKey}, ${l.categoryId}::uuid, ${l.categoryKey},
      ${l.localityId}::uuid, ${l.localityName}, ${l.district}, ${l.listingType}::"ListingType", ${l.status}::"ListingStatus",
      ${l.title}, ${l.description}, ${l.language}::"Language", ${l.priceInr}, ${l.negotiable}, ${l.openToExchange},
      ${l.condition}::"ItemCondition", ${attrs}::jsonb,
      ST_GeogFromText(${pointWkt(l.lat, l.lng)}), ST_GeogFromText(${pointWkt(pub.publicLat, pub.publicLng)}),
      ${l.locationPrecision}::"LocationPrecision", ${pub.publicLat}, ${pub.publicLng}, ${l.fuzzEpoch},
      NULL,
      ${l.priceVerdict}::"PriceVerdict", ${l.riskScore}, ${l.riskLevel}::"RiskLevel", ${l.viewsCount}, ${l.savesCount},
      ${publishedAt}, ${expiresAt}, NULL, NULL)
    ON CONFLICT DO NOTHING`;

  for (const m of l.media) {
    await db.$executeRaw`
      INSERT INTO listing_media (id, listing_id, type, status, sort_order, object_key_raw, url_thumb, url_card, url_full,
        mime_type, size_bytes, width, height, phash, taken_in_app, blurhash)
      VALUES (${m.id}::uuid, ${m.listingId}::uuid, 'IMAGE'::"MediaType", 'READY'::"MediaStatus", ${m.sortOrder},
        ${m.objectKeyRaw}, ${m.urlThumb}, ${m.urlCard}, ${m.urlFull}, ${m.mimeType}, ${m.sizeBytes}, ${m.width},
        ${m.height}, ${m.phash}::bigint, ${m.takenInApp}, ${m.blurhash})
      ON CONFLICT DO NOTHING`;
  }

  const vec = vectorLiteral(buildEmbedding(l.categoryKey, l.index));
  await db.$executeRaw`
    INSERT INTO listing_embeddings (listing_id, model_name, text_vec, text_hash)
    VALUES (${l.id}::uuid, 'text-embedding-004', ${vec}::vector, ${`beta-seed-${String(l.index)}`})
    ON CONFLICT DO NOTHING`;
}

async function main(): Promise<void> {
  const secret =
    process.env.LOCATION_FUZZ_SECRET && process.env.LOCATION_FUZZ_SECRET.length >= 32
      ? process.env.LOCATION_FUZZ_SECRET
      : DEV_FALLBACK_FUZZ_SECRET;
  if (secret === DEV_FALLBACK_FUZZ_SECRET) {
    console.warn('[seed_beta] LOCATION_FUZZ_SECRET missing/short; using dev-only fallback secret');
  }

  const db = new PrismaClient();
  const now = Date.now();
  try {
    for (const l of BETA_SEED_LISTINGS) {
      await seedBetaListing(db, l, secret, now);
    }

    const byMode = await db.$queryRaw<Array<{ mode_key: string; active: bigint }>>`
      SELECT c.mode_key, count(*) AS active
      FROM listings l
      JOIN categories c ON l.category_key = c.key
      WHERE l.status = 'ACTIVE'
      GROUP BY c.mode_key
      ORDER BY c.mode_key`;

    const summary = await db.$queryRaw<
      Array<{ active_total: bigint; users: bigint; localities: bigint; categories: bigint }>
    >`
      SELECT
        (SELECT count(*) FROM listings WHERE status = 'ACTIVE') AS active_total,
        (SELECT count(*) FROM users) AS users,
        (SELECT count(*) FROM localities) AS localities,
        (SELECT count(*) FROM categories) AS categories`;

    const s = summary[0];
    console.log(
      `[seed_beta] done: beta_catalog=${String(BETA_SEED_LISTINGS.length)} active_total=${String(s?.active_total ?? 0n)} users=${String(s?.users ?? 0n)} localities=${String(s?.localities ?? 0n)} categories=${String(s?.categories ?? 0n)}`,
    );
    console.log(
      '[seed_beta] active_by_mode:',
      byMode.map((r) => `${r.mode_key}=${String(r.active)}`).join(' '),
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error('[seed_beta] failed:', err);
  process.exit(1);
});
