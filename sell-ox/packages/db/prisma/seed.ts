/**
 * Sell-Ox deterministic Kerala seed runner (P0-DB-04, 03 §9).
 *
 * Idempotent: every row has a deterministic UUIDv5 id and is written with an upsert /
 * `ON CONFLICT` / `skipDuplicates`, so running twice yields identical row counts.
 * Spatial columns are written with parameterized `$executeRaw` + `ST_GeogFromText`.
 * Listing `public_location` is derived with `computeFuzzedLocation` (never raw `location`).
 */
import { PrismaClient, Prisma } from '@prisma/client';
import { computeFuzzedLocation } from '../src/utils/fuzz.js';
import { SEED_CATEGORIES, SEED_MODES } from './seed_data/categories.js';
import { SEED_LOCALITIES, SEED_SAFE_MEET_SPOTS } from './seed_data/localities.js';
import { buildEmbedding, SEED_LISTINGS, type SeedListingDef } from './seed_data/listings.js';
import {
  SEED_CONVERSATIONS,
  SEED_PRICE_HISTORY,
  SEED_REPORTS,
  SEED_RISK_SIGNALS,
  SEED_SAVED_SEARCHES,
  SEED_WATCHES,
} from './seed_data/transactions.js';
import {
  SEED_API_TOKENS,
  SEED_AUTH_IDENTITIES,
  SEED_MCP_CLIENTS,
  SEED_USERS,
  SEED_VERIFICATIONS,
} from './seed_data/users.js';

const DEV_FALLBACK_FUZZ_SECRET = 'sellox-dev-only-location-fuzz-secret-0123456789';
const DAY_MS = 86_400_000;

function pointWkt(lat: number, lng: number): string {
  return `SRID=4326;POINT(${String(lng)} ${String(lat)})`;
}

/** Converts a GeoJSON Polygon string (outer ring only) to EWKT for `ST_GeogFromText`. */
function polygonWkt(geoJson: string): string {
  const parsed = JSON.parse(geoJson) as { type: string; coordinates: number[][][] };
  if (parsed.type !== 'Polygon') throw new Error(`Expected Polygon, got ${parsed.type}`);
  const rings = parsed.coordinates.map((ring) => `(${ring.map(([x, y]) => `${String(x)} ${String(y)}`).join(',')})`);
  return `SRID=4326;POLYGON(${rings.join(',')})`;
}

function vectorLiteral(values: readonly number[]): string {
  return `[${values.join(',')}]`;
}

async function seedReference(db: PrismaClient): Promise<void> {
  for (const m of SEED_MODES) {
    const data = {
      nameEn: m.nameEn,
      nameMl: m.nameMl,
      themePrimaryHex: m.themePrimaryHex,
      iconKey: m.iconKey,
      defaultRadiusKm: m.defaultRadiusKm,
      sortOrder: m.sortOrder,
      isVirtual: m.isVirtual,
      enabled: m.enabled,
      launchPhase: m.launchPhase,
    };
    await db.mode.upsert({ where: { key: m.key }, create: { key: m.key, ...data }, update: data });
  }

  for (const l of SEED_LOCALITIES) {
    await db.$executeRaw`
      INSERT INTO localities (id, slug, name_en, name_ml, aliases, district, state, pincode, lat, lng,
        default_radius_m, centroid, polygon, is_service_active, launch_phase, popularity_rank)
      VALUES (${l.id}::uuid, ${l.slug}, ${l.nameEn}, ${l.nameMl}, ${l.aliases as string[]}::text[], ${l.district},
        ${l.state}, ${l.pincode}, ${l.lat}, ${l.lng}, ${l.defaultRadiusM},
        ST_GeogFromText(${pointWkt(l.lat, l.lng)}), ST_GeogFromText(${polygonWkt(l.polygonGeoJson)}),
        ${l.isServiceActive}, ${l.launchPhase}, ${l.popularityRank})
      ON CONFLICT (id) DO UPDATE SET
        slug = EXCLUDED.slug, name_en = EXCLUDED.name_en, name_ml = EXCLUDED.name_ml, aliases = EXCLUDED.aliases,
        district = EXCLUDED.district, pincode = EXCLUDED.pincode, lat = EXCLUDED.lat, lng = EXCLUDED.lng,
        default_radius_m = EXCLUDED.default_radius_m, centroid = EXCLUDED.centroid, polygon = EXCLUDED.polygon,
        is_service_active = EXCLUDED.is_service_active, launch_phase = EXCLUDED.launch_phase,
        popularity_rank = EXCLUDED.popularity_rank, updated_at = now()`;
  }

  for (const s of SEED_SAFE_MEET_SPOTS) {
    await db.$executeRaw`
      INSERT INTO safe_meet_spots (id, locality_id, name_en, name_ml, spot_type, address, lat, lng, location, has_cctv, is_24_hours)
      VALUES (${s.id}::uuid, ${s.localityId}::uuid, ${s.nameEn}, ${s.nameMl}, ${s.spotType}, ${s.address},
        ${s.lat}, ${s.lng}, ST_GeogFromText(${pointWkt(s.lat, s.lng)}), ${s.hasCctv}, ${s.is24Hours})
      ON CONFLICT (id) DO UPDATE SET
        locality_id = EXCLUDED.locality_id, name_en = EXCLUDED.name_en, name_ml = EXCLUDED.name_ml,
        spot_type = EXCLUDED.spot_type, address = EXCLUDED.address, lat = EXCLUDED.lat, lng = EXCLUDED.lng,
        location = EXCLUDED.location, has_cctv = EXCLUDED.has_cctv, is_24_hours = EXCLUDED.is_24_hours, updated_at = now()`;
  }

  for (const c of SEED_CATEGORIES) {
    const data = {
      key: c.key,
      modeKey: c.modeKey,
      nameEn: c.nameEn,
      nameMl: c.nameMl,
      iconKey: c.iconKey,
      sortOrder: c.sortOrder,
      enabled: c.enabled,
      allowsSale: c.allowsSale,
      allowsRent: c.allowsRent,
      allowsGiveaway: c.allowsGiveaway,
      listingValidityDays: c.listingValidityDays,
      schemaVersion: c.schemaVersion,
      schemaJson: c.schemaJson as unknown as Prisma.InputJsonValue,
    };
    await db.category.upsert({ where: { id: c.id }, create: { id: c.id, ...data }, update: data });
  }
}

async function seedUsers(db: PrismaClient): Promise<void> {
  const now = new Date();
  for (const u of SEED_USERS) {
    const data = {
      phoneE164: u.phoneE164,
      email: u.email,
      displayName: u.displayName,
      bio: u.bio,
      avatarUrl: u.avatarUrl,
      role: u.role,
      language: u.language,
      preferredModeKey: u.preferredModeKey,
      homeLocalityId: u.homeLocalityId,
      isDealer: u.isDealer,
      quotaTier: u.quotaTier,
      phoneVerified: u.phoneVerified,
      emailVerified: u.emailVerified,
      govtIdVerified: u.govtIdVerified,
      ratingAvg: u.ratingAvg,
      ratingCount: u.ratingCount,
      soldCount: u.soldCount,
      responseTimeMedianS: u.responseTimeMedianS,
      responseRatePct: u.responseRatePct,
      trustScore: u.trustScore,
      quietHours: u.quietHours === null ? Prisma.JsonNull : (u.quietHours as unknown as Prisma.InputJsonValue),
      lastActiveAt: now,
    };
    await db.user.upsert({ where: { id: u.id }, create: { id: u.id, ...data }, update: data });
  }
  for (const a of SEED_AUTH_IDENTITIES) {
    const data = { userId: a.userId, provider: a.provider, providerSub: a.providerSub, identifier: a.identifier, verifiedAt: now };
    await db.authIdentity.upsert({ where: { id: a.id }, create: { id: a.id, ...data }, update: data });
  }
  for (const v of SEED_VERIFICATIONS) {
    const data = {
      userId: v.userId,
      type: v.type,
      status: v.status,
      providerRef: v.providerRef,
      maskedTarget: v.maskedTarget,
      verifiedAt: v.status === 'VERIFIED' ? now : null,
    };
    await db.verification.upsert({ where: { id: v.id }, create: { id: v.id, ...data }, update: data });
  }
  for (const c of SEED_MCP_CLIENTS) {
    const data = {
      clientId: c.clientId,
      name: c.name,
      description: c.description,
      redirectUris: [...c.redirectUris],
      allowedScopes: [...c.allowedScopes],
      isFirstParty: c.isFirstParty,
    };
    await db.mcpClient.upsert({ where: { id: c.id }, create: { id: c.id, ...data }, update: data });
  }
  for (const t of SEED_API_TOKENS) {
    const data = {
      userId: t.userId,
      name: t.name,
      tokenPrefix: t.tokenPrefix,
      tokenHash: t.tokenHash,
      scopes: [...t.scopes],
      quotaTier: t.quotaTier,
      expiresAt: t.expiresAt,
    };
    await db.apiToken.upsert({ where: { id: t.id }, create: { id: t.id, ...data }, update: data });
  }
}

async function seedListing(db: PrismaClient, l: SeedListingDef, secret: string, now: number): Promise<void> {
  const exact = l.locationPrecision === 'EXACT';
  const pub = exact
    ? { publicLat: l.lat, publicLng: l.lng }
    : computeFuzzedLocation(l.lat, l.lng, l.id, secret, l.fuzzEpoch);

  const live = l.status !== 'DRAFT' && l.status !== 'PENDING_REVIEW';
  const expired = l.status === 'EXPIRED';
  const publishedAt = live ? new Date(now - (expired ? l.validityDays + 3 : l.publishedDaysAgo) * DAY_MS) : null;
  const expiresAt = publishedAt ? new Date(publishedAt.getTime() + l.validityDays * DAY_MS) : null;
  const soldAt = l.status === 'SOLD' ? new Date(now - 2 * DAY_MS) : null;
  const reservedUntil = l.status === 'RESERVED' ? new Date(now + 2 * DAY_MS) : null;
  const boundaryWkt = l.boundaryGeoJson ? polygonWkt(l.boundaryGeoJson) : null;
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
      CASE WHEN ${boundaryWkt}::text IS NULL THEN NULL ELSE ST_GeogFromText(${boundaryWkt}::text) END,
      ${l.priceVerdict}::"PriceVerdict", ${l.riskScore}, ${l.riskLevel}::"RiskLevel", ${l.viewsCount}, ${l.savesCount},
      ${publishedAt}, ${expiresAt}, ${soldAt}, ${reservedUntil})
    ON CONFLICT (id) DO UPDATE SET
      public_code = EXCLUDED.public_code, seller_id = EXCLUDED.seller_id, mode_key = EXCLUDED.mode_key,
      category_id = EXCLUDED.category_id, category_key = EXCLUDED.category_key, locality_id = EXCLUDED.locality_id,
      locality_name = EXCLUDED.locality_name, district = EXCLUDED.district, listing_type = EXCLUDED.listing_type,
      status = EXCLUDED.status, title = EXCLUDED.title, description = EXCLUDED.description, language = EXCLUDED.language,
      price_inr = EXCLUDED.price_inr, negotiable = EXCLUDED.negotiable, open_to_exchange = EXCLUDED.open_to_exchange,
      condition = EXCLUDED.condition, attributes = EXCLUDED.attributes, location = EXCLUDED.location,
      public_location = EXCLUDED.public_location, location_precision = EXCLUDED.location_precision,
      public_lat = EXCLUDED.public_lat, public_lng = EXCLUDED.public_lng, fuzz_epoch = EXCLUDED.fuzz_epoch,
      boundary = EXCLUDED.boundary, price_verdict = EXCLUDED.price_verdict, risk_score = EXCLUDED.risk_score,
      risk_level = EXCLUDED.risk_level, views_count = EXCLUDED.views_count, saves_count = EXCLUDED.saves_count,
      published_at = EXCLUDED.published_at, expires_at = EXCLUDED.expires_at, sold_at = EXCLUDED.sold_at,
      reserved_until = EXCLUDED.reserved_until, updated_at = now()`;

  for (const m of l.media) {
    await db.$executeRaw`
      INSERT INTO listing_media (id, listing_id, type, status, sort_order, object_key_raw, url_thumb, url_card, url_full,
        mime_type, size_bytes, width, height, phash, taken_in_app, blurhash)
      VALUES (${m.id}::uuid, ${m.listingId}::uuid, 'IMAGE'::"MediaType", 'READY'::"MediaStatus", ${m.sortOrder},
        ${m.objectKeyRaw}, ${m.urlThumb}, ${m.urlCard}, ${m.urlFull}, ${m.mimeType}, ${m.sizeBytes}, ${m.width},
        ${m.height}, ${m.phash}::bigint, ${m.takenInApp}, ${m.blurhash})
      ON CONFLICT (id) DO UPDATE SET
        sort_order = EXCLUDED.sort_order, object_key_raw = EXCLUDED.object_key_raw, url_thumb = EXCLUDED.url_thumb,
        url_card = EXCLUDED.url_card, url_full = EXCLUDED.url_full, size_bytes = EXCLUDED.size_bytes,
        phash = EXCLUDED.phash, taken_in_app = EXCLUDED.taken_in_app, blurhash = EXCLUDED.blurhash, updated_at = now()`;
  }

  const vec = vectorLiteral(buildEmbedding(l.categoryKey, l.index));
  await db.$executeRaw`
    INSERT INTO listing_embeddings (listing_id, model_name, text_vec, text_hash)
    VALUES (${l.id}::uuid, 'text-embedding-004', ${vec}::vector, ${`seed-${String(l.index + 1)}`})
    ON CONFLICT (listing_id) DO UPDATE SET text_vec = EXCLUDED.text_vec, text_hash = EXCLUDED.text_hash, updated_at = now()`;
}

async function seedTransactions(db: PrismaClient, now: number): Promise<void> {
  for (const p of SEED_PRICE_HISTORY) {
    await db.listingPriceHistory.upsert({
      where: { id: p.id },
      create: { id: p.id, listingId: p.listingId, oldPriceInr: p.oldPriceInr, newPriceInr: p.newPriceInr, changedById: p.changedById, changedAt: new Date(now - p.daysAgo * DAY_MS) },
      update: { oldPriceInr: p.oldPriceInr, newPriceInr: p.newPriceInr, changedAt: new Date(now - p.daysAgo * DAY_MS) },
    });
  }

  for (const w of SEED_WATCHES) {
    await db.watch.upsert({
      where: { userId_listingId: { userId: w.userId, listingId: w.listingId } },
      create: { userId: w.userId, listingId: w.listingId, priceAtWatchInr: w.priceAtWatchInr, createdAt: new Date(now - w.daysAgo * DAY_MS) },
      update: { priceAtWatchInr: w.priceAtWatchInr },
    });
  }

  for (const s of SEED_SAVED_SEARCHES) {
    await db.$executeRaw`
      INSERT INTO saved_searches (id, user_id, name, mode_key, category_id, query_text, filters_json, center, radius_m, alert_frequency)
      VALUES (${s.id}::uuid, ${s.userId}::uuid, ${s.name}, ${s.modeKey}, ${s.categoryId}::uuid, ${s.queryText},
        ${JSON.stringify(s.filtersJson)}::jsonb, ST_GeogFromText(${pointWkt(s.centerLat, s.centerLng)}), ${s.radiusM},
        ${s.alertFrequency}::"AlertFrequency")
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name, mode_key = EXCLUDED.mode_key, category_id = EXCLUDED.category_id,
        query_text = EXCLUDED.query_text, filters_json = EXCLUDED.filters_json, center = EXCLUDED.center,
        radius_m = EXCLUDED.radius_m, alert_frequency = EXCLUDED.alert_frequency, updated_at = now()`;
  }

  for (const c of SEED_CONVERSATIONS) {
    const last = c.messages[c.messages.length - 1];
    const lastAt = last ? new Date(now - last.minutesAgo * 60_000) : null;
    const base = {
      listingId: c.listingId,
      buyerId: c.buyerId,
      sellerId: c.sellerId,
      status: c.status,
      dealStage: c.dealStage,
      phoneRevealedToBuyer: c.phoneRevealedToBuyer,
      buyerUnreadCount: c.buyerUnread,
      sellerUnreadCount: c.sellerUnread,
      lastMessageAt: lastAt,
    };
    await db.conversation.upsert({ where: { id: c.id }, create: { id: c.id, ...base }, update: base });
    for (const m of c.messages) {
      const md = { conversationId: c.id, senderId: m.senderId, type: m.type, body: m.body, riskFlags: [...m.riskFlags], createdAt: new Date(now - m.minutesAgo * 60_000) };
      await db.message.upsert({ where: { id: m.id }, create: { id: m.id, ...md }, update: md });
    }
    if (last) await db.conversation.update({ where: { id: c.id }, data: { lastMessageId: last.id } });
  }

  for (const r of SEED_REPORTS) {
    const data = { reporterId: r.reporterId, targetType: 'LISTING' as const, targetId: r.targetListingId, targetListingId: r.targetListingId, reason: r.reason, details: r.details, status: r.status };
    await db.report.upsert({ where: { id: r.id }, create: { id: r.id, ...data }, update: data });
  }

  for (const s of SEED_RISK_SIGNALS) {
    const data = {
      targetType: 'LISTING' as const,
      targetId: s.listingId,
      listingId: s.listingId,
      userId: s.userId,
      signalType: s.signalType,
      riskLevel: s.riskLevel,
      score: s.score,
      details: s.details as unknown as Prisma.InputJsonValue,
    };
    await db.riskSignal.upsert({ where: { id: s.id }, create: { id: s.id, ...data }, update: data });
  }
}

async function main(): Promise<void> {
  const secret = process.env.LOCATION_FUZZ_SECRET && process.env.LOCATION_FUZZ_SECRET.length >= 32
    ? process.env.LOCATION_FUZZ_SECRET
    : DEV_FALLBACK_FUZZ_SECRET;
  if (secret === DEV_FALLBACK_FUZZ_SECRET) {
    console.warn('[seed] LOCATION_FUZZ_SECRET missing/short; using dev-only fallback secret');
  }
  const db = new PrismaClient();
  const now = Date.now();
  try {
    await seedReference(db);
    await seedUsers(db);
    for (const l of SEED_LISTINGS) await seedListing(db, l, secret, now);
    await seedTransactions(db, now);

    const counts = await db.$queryRaw<Array<{ t: string; n: bigint }>>`
      SELECT 'localities' AS t, count(*) AS n FROM localities
      UNION ALL SELECT 'users', count(*) FROM users
      UNION ALL SELECT 'categories', count(*) FROM categories
      UNION ALL SELECT 'listings', count(*) FROM listings
      UNION ALL SELECT 'listing_media', count(*) FROM listing_media
      UNION ALL SELECT 'listing_embeddings', count(*) FROM listing_embeddings
      UNION ALL SELECT 'conversations', count(*) FROM conversations
      UNION ALL SELECT 'messages', count(*) FROM messages
      UNION ALL SELECT 'plot_boundaries', count(*) FROM listings WHERE boundary IS NOT NULL`;
    console.log('[seed] done:', counts.map((c) => `${c.t}=${String(c.n)}`).join(' '));
  } finally {
    await db.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error('[seed] failed:', err);
  process.exit(1);
});
